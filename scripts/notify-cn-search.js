const { execFileSync } = require('node:child_process');
const { setTimeout } = require('node:timers/promises');
const { INDEXNOW_KEYS, getProductionBaseUrls } = require('./lib/site-variant');
const {
  diffSitemaps,
  isEligibleUrl,
  postIndexNow,
  readSitemapFiles,
  selectPrioritizedUrls
} = require('./submit-indexnow');
const { postBaiduPush, selectBaiduUrls } = require('./submit-baidu');

function readDeployment(remaining = 15_000) {
  const args = ['get', 'deployment/fastgpt-home', '-o', 'json', '--request-timeout=10s'];
  const timeout = Math.min(15_000, remaining);
  return JSON.parse(execFileSync('kubectl', args, { timeout, encoding: 'utf8' }));
}

async function notify({
  before,
  outDir,
  target,
  image,
  token,
  report = (line) => console.log(`- ${line}`),
  read = readDeployment,
  now = Date.now,
  sleep = setTimeout,
  fetchImpl: send = fetch
}) {
  function check(remaining) {
    try {
      const { metadata, spec, status = {} } = read(remaining);
      const container = spec.template.spec.containers.find((c) => c.name === 'fastgpt-home');
      if (`${metadata.uid}:${metadata.generation}` !== target || container?.image !== image) {
        return 'superseded';
      }
      if (metadata.deletionTimestamp) return 'deleting';
      if (status.observedGeneration !== metadata.generation) return 'pending';
      const failed = status.conditions?.some(
        (c) => c.type === 'Progressing' && c.reason === 'ProgressDeadlineExceeded'
      );
      if (failed) return 'failed';

      const count = spec.replicas;
      const ready =
        count > 0 &&
        status.updatedReplicas === count &&
        status.replicas === count &&
        status.availableReplicas === count;
      return ready ? 'ready' : 'pending';
    } catch {
      return 'deployment check failed';
    }
  }

  const site = getProductionBaseUrls().cn;
  const host = new URL(site).hostname;
  let changes;
  try {
    const { before: snapshot, after } = await readSitemapFiles(before, outDir, site);
    const urls = Object.keys(snapshot);
    if (urls.length && urls.every((url) => isEligibleUrl(url, host)) && Object.keys(after).length) {
      changes = diffSitemaps(snapshot, after);
    }
  } catch {
    // Missing inputs skip delivery, but the rollout still needs a result.
  }

  const deadline = now() + 600_000;
  let state;
  for (let remaining = deadline - now(); remaining > 0; remaining = deadline - now()) {
    const previous = state;
    state = target ? check(remaining) : 'target unavailable';
    // Allow one failed read in a row. Never retry a confirmed terminal state or a POST.
    const retry = state === 'deployment check failed' && previous !== state;
    if ((!retry && state !== 'pending') || now() >= deadline) break;
    if (!previous) report('Rollout pending. Search notifications pending.');
    await sleep(Math.min(15_000, deadline - now()));
  }
  if (now() >= deadline) state = 'timeout';
  report(`Rollout: ${state}`);
  if (state !== 'ready' || !changes) {
    const reason = state !== 'ready' ? state : 'snapshot or export unavailable';
    report(`IndexNow: skipped (${reason})`);
    report(`Baidu: skipped (${reason})`);
    return;
  }

  const options = {
    retries: 0,
    fetchImpl(url, init) {
      // A string body lets fetch replay a POST after HTTP 421. Send a one-shot stream.
      const body = new Blob([init.body]);
      return send(url, {
        ...init,
        headers: { ...init.headers, 'content-length': String(body.size) },
        body: body.stream(),
        duplex: 'half',
        redirect: 'error'
      });
    }
  };
  const live = [...changes.added, ...changes.modified];
  const index = selectPrioritizedUrls([...live, ...changes.removed], host);
  const key = INDEXNOW_KEYS.cn;
  const result = await postIndexNow({
    host,
    key,
    keyLocation: `${site}/${key}.txt`,
    urls: index.urls,
    ...options
  });
  report(
    `IndexNow: ${result.status} (${result.submitted}/${result.planned}, ${index.truncated} truncated)`
  );

  if (!token?.trim()) return report('Baidu: skipped (token missing)');
  const baidu = selectBaiduUrls(live, host);
  if (!baidu.urls.length) return report('Baidu: skipped (no eligible URLs)');
  state = check();
  if (state !== 'ready') return report(`Baidu: skipped (${state})`);
  const push = await postBaiduPush({ site, token, urls: baidu.urls, ...options });
  report(`Baidu: ${push.status} (${push.submitted}/${push.planned}, ${baidu.truncated} truncated)`);
}

if (require.main === module) {
  const { BAIDU_PUSH_TOKEN: token, IMAGE_NAME, IMAGE_DIGEST } = process.env;
  delete process.env.BAIDU_PUSH_TOKEN;
  const [target, before, outDir] = process.argv.slice(2);
  notify({ target, before, outDir, token, image: `${IMAGE_NAME}@${IMAGE_DIGEST}` });
}

module.exports = { notify };
