const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout } = require('node:timers/promises');
const { INDEXNOW_KEYS, getProductionBaseUrls } = require('./lib/site-variant');
const {
  diffSitemaps,
  loadSitemap,
  postIndexNow,
  selectPrioritizedUrls
} = require('./submit-indexnow');
const { postBaiduPush, selectBaiduUrls } = require('./submit-baidu');

function readDeployment() {
  return JSON.parse(
    execFileSync(
      'kubectl',
      ['get', 'deployment/fastgpt-home', '-o', 'json', '--request-timeout=10s'],
      { timeout: 15000, encoding: 'utf8' }
    )
  );
}

function rolloutState({ metadata, spec, status = {} }, target, image) {
  const container = spec.template.spec.containers.find((c) => c.name === 'fastgpt-home');
  if (`${metadata.uid}:${metadata.generation}` !== target || container?.image !== image) {
    return 'superseded';
  }
  if (status.observedGeneration !== metadata.generation) return 'pending';
  if (
    status.conditions?.some(
      (c) => c.type === 'Progressing' && c.reason === 'ProgressDeadlineExceeded'
    )
  ) {
    return 'failed';
  }
  const count = spec.replicas;
  return count > 0 &&
    status.updatedReplicas === count &&
    status.replicas === count &&
    status.availableReplicas === count
    ? 'ready'
    : 'pending';
}

async function notify({
  before,
  outDir,
  target,
  image,
  token,
  report,
  read = readDeployment,
  now = Date.now,
  sleep = setTimeout,
  fetchImpl = fetch
}) {
  const site = getProductionBaseUrls().cn;
  const host = new URL(site).hostname;
  let changes;
  try {
    const snapshot = JSON.parse(fs.readFileSync(before, 'utf8'));
    if (
      !snapshot ||
      typeof snapshot !== 'object' ||
      !Object.keys(snapshot).length ||
      Array.isArray(snapshot)
    ) {
      throw new Error('Invalid snapshot');
    }
    const after = await loadSitemap(
      (url) => fs.readFileSync(path.join(outDir, new URL(url).pathname), 'utf8'),
      site
    );
    if (Object.keys(after).length) changes = diffSitemaps(snapshot, after);
  } catch {
    // Still report rollout status when the sitemap inputs are unavailable.
  }

  function check() {
    try {
      return rolloutState(read(), target, image);
    } catch {
      return 'deployment check failed';
    }
  }

  const deadline = now() + 600_000;
  let state = check();
  if (state === 'pending') report('Rollout pending. Search notifications pending.');
  while (state === 'pending') {
    const remaining = deadline - now();
    if (remaining <= 0) {
      state = 'timeout';
      break;
    }
    await sleep(Math.min(15_000, remaining));
    state = check();
    if (now() > deadline) state = 'timeout';
  }
  report(`Rollout: ${state}`);
  if (state !== 'ready' || !changes) {
    const reason = state !== 'ready' ? state : 'snapshot or export unavailable';
    report(`IndexNow: skipped (${reason})`);
    report(`Baidu: skipped (${reason})`);
    return;
  }

  // Only readiness checks repeat. A lost POST response may already mean acceptance.
  const options = {
    retries: 0,
    fetchImpl: (url, init) => fetchImpl(url, { ...init, redirect: 'error' })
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
  const env = process.env;
  notify({
    before: process.argv[2],
    outDir: process.argv[3],
    target: env.DEPLOYMENT_TARGET,
    image: `${env.IMAGE_NAME}@${env.IMAGE_DIGEST}`,
    token: env.BAIDU_PUSH_TOKEN,
    report: (line) => {
      console.log(line);
      fs.appendFileSync(env.GITHUB_STEP_SUMMARY, `- ${line}\n`);
    }
  });
}

module.exports = { notify };
