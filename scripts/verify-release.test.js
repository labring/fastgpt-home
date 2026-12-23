const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const packageJson = require('../package.json');
const packageLock = require('../package-lock.json');

const {
  appendP1HistoricalBaselineAdvisories,
  createReleaseRecord,
  extractP1SuccessMeasurement,
  finalizeReleaseRecord,
  getSourceExecutionOrder,
  getVariantExecutionOrder,
  getVariantSteps,
  parseArgs: parseReleaseArgs
} = require('./verify-release');
const { recordStep, recordVariantOutcome } = require('./lib/release-record');
const { variantEnvironment } = require('./lib/release-artifacts');
const { buildOwnerExpectationSet, parseArgs } = require('./verify-faq-metadata');
const { normalizeFaqMetadataPolicy } = require('./generate-faq-metadata');
const { verifyNginxHeaderCoverage } = require('./verify-p0');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'out');

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function writeFaqFixture(record) {
  const metadata = normalizeFaqMetadataPolicy({
    title: record.Title,
    description: record.Description
  });
  const jsonLd = JSON.stringify({ '@type': 'Question', name: record.Question }).replaceAll(
    '<',
    '\\u003c'
  );
  const html = [
    '<!doctype html>',
    `<title>${escapeHtml(metadata.title)}</title>`,
    `<meta name="description" content="${escapeHtml(metadata.description)}">`,
    `<meta name="keywords" content="${escapeHtml(record.Keywords.split(', ').join(','))}">`,
    `<h1>${escapeHtml(record.Question)}</h1>`,
    `<script type="application/ld+json">${jsonLd}</script>`
  ].join('');
  const fixturePath = path.join(OUT_DIR, 'faq', `${record.routeKey}.html`);
  fs.mkdirSync(path.dirname(fixturePath), { recursive: true });
  fs.writeFileSync(fixturePath, html);
}

function hasCaseInsensitiveRouteCollision(records) {
  const routeKeys = new Set();
  for (const { routeKey } of records) {
    const normalized = routeKey.toLowerCase();
    if (routeKeys.has(normalized)) return true;
    routeKeys.add(normalized);
  }
  return false;
}

function isCaseSensitiveFilesystem() {
  const probeDir = fs.mkdtempSync(path.join(ROOT, '.faq-case-probe-'));
  const uppercaseProbe = path.join(probeDir, 'CaseProbe');
  const lowercaseProbe = path.join(probeDir, 'caseprobe');
  try {
    fs.writeFileSync(uppercaseProbe, 'case probe');
    return !fs.existsSync(lowercaseProbe);
  } finally {
    fs.rmSync(probeDir, { recursive: true, force: true });
  }
}

function failure(label, output, variant = 'io') {
  const id = label.startsWith('P1 ') ? 'p1.export' : 'test.failure';
  return { id, label, variant, command: 'npm run verify:p1', output };
}

// Exercise the real CLI and the relevant child boundary; other source gates run once in release.
function runSourceBoundary(root, executableArgument) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'release-source-boundary-'));
  const preload = path.join(temporary, 'preload.cjs');
  const trace = path.join(temporary, 'trace.jsonl');
  fs.writeFileSync(preload, `
const fs = require('node:fs');
const child = require('node:child_process');
const spawn = child.spawnSync;
child.spawnSync = (command, args, options) => {
  if (args.includes(${JSON.stringify(executableArgument)})) {
    fs.appendFileSync(${JSON.stringify(trace)}, JSON.stringify({ command, args }) + '\\n');
    return spawn(command, args, options);
  }
  return { status: 0, stdout: '', stderr: '' };
};
`);
  try {
    const result = spawnSync(process.execPath, ['--require', preload, 'scripts/verify-release.js', '--source-only'], {
      cwd: root, encoding: 'utf8',
      env: { ...process.env, PATH: `${path.join(ROOT, 'node_modules/.bin')}${path.delimiter}${process.env.PATH}` }
    });
    assert(fs.existsSync(trace), `Required source boundary did not execute: ${executableArgument}`);
    assert.equal(fs.readFileSync(trace, 'utf8').trim().split('\n').length, 1);
    return result;
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

test('Nginx security headers follow the active server and cache locations', () => {
  const config = fs.readFileSync(path.join(ROOT, 'nginx.conf'), 'utf8');
  verifyNginxHeaderCoverage(config);
  for (const match of config.matchAll(/include \/etc\/nginx\/(?:embeddable-)?security-headers\.conf;/g)) {
    const missingInclude = config.slice(0, match.index) + config.slice(match.index + match[0].length);
    assert.throws(() => verifyNginxHeaderCoverage(missingInclude), /Security headers missing/);
  }
  verifyNginxHeaderCoverage(config.replace(/  location \/images\/ \{[\s\S]*?\n  \}/, ''));
  assert.throws(
    () => verifyNginxHeaderCoverage(config + '\nlocation /new/ {\nadd_header Cache-Control "public";\n}\n'),
    /Security headers missing from location \/new\//
  );
});

test('production retries transient GHCR push failures and emits a validated sha256 digest before rollout', () => {
  const workflow = require('js-yaml').load(
    fs.readFileSync(path.join(ROOT, '.github/workflows/fastgpt-home-image.yml'), 'utf8')
  );
  const steps = workflow.jobs['build-fastgpt-landingpage-images'].steps;
  const loginIndex = steps.findIndex((step) => step.uses === 'docker/login-action@v3');
  const pushIndex = steps.findIndex((step) => step.id === 'build');
  const deployIndex = steps.findIndex((step) => step.id === 'cn_deploy');
  assert.ok(loginIndex >= 0 && pushIndex > loginIndex && deployIndex > pushIndex);

  const step = steps[pushIndex];
  assert.equal(step.name, 'Push the verified Docker image');
  assert.equal(step.env?.IMAGE_TAG, '${{ github.sha }}');
  assert.equal(steps[deployIndex].env.IMAGE_DIGEST, '${{ steps.build.outputs.digest }}');

  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'release-push-retry-'));
  const sha = 'eff9b5aa53207e98dfaa577e8eb1c2a1fc407455';
  const imageName = workflow.env.IMAGE_NAME;
  const targetRef = `${imageName}:${sha}`;
  const validDigest = `sha256:${'b'.repeat(64)}`;
  const otherDigest = `sha256:${'c'.repeat(64)}`;
  try {
    fs.writeFileSync(
      path.join(temporary, 'docker'),
      `#!/bin/bash
set -euo pipefail
printf '%s\\n' "$*" >> "$DOCKER_LOG"
case "$1" in
  tag)
    [[ "$2" == "fastgpt-home-verified:${sha}" && "$3" == "${targetRef}" ]]
    if [[ "\${TAG_EXIT:-0}" != "0" ]]; then exit "$TAG_EXIT"; fi
    exit 0
    ;;
  push)
    [[ "$2" == "${targetRef}" ]]
    count=0
    if [[ -f "$PUSH_COUNT" ]]; then count="$(cat "$PUSH_COUNT")"; fi
    count=$((count + 1))
    printf '%s' "$count" > "$PUSH_COUNT"
    if [[ "$count" -le "\${FAIL_PUSHES:-0}" ]]; then
      echo "unknown blob" >&2
      exit 1
    fi
    exit 0
    ;;
  inspect)
    [[ "$2" == "--format={{range .RepoDigests}}{{println .}}{{end}}" && "$3" == "${targetRef}" ]]
    if [[ "\${INSPECT_EXIT:-0}" != "0" ]]; then exit "$INSPECT_EXIT"; fi
    printf '%b' "$INSPECT_OUTPUT"
    exit 0
    ;;
  *)
    exit 2
    ;;
esac
`,
      { mode: 0o755 }
    );
    fs.writeFileSync(
      path.join(temporary, 'sleep'),
      `#!/bin/bash
printf '%s\\n' "$1" >> "$SLEEP_LOG"
`,
      { mode: 0o755 }
    );

    const runStep = (envOverrides = {}) => {
      const output = path.join(temporary, 'github-output');
      const pushCount = path.join(temporary, 'push-count');
      const dockerLog = path.join(temporary, 'docker-log');
      const sleepLog = path.join(temporary, 'sleep-log');
      for (const file of [output, pushCount, dockerLog, sleepLog]) fs.rmSync(file, { force: true });
      const result = spawnSync('bash', ['-c', step.run], {
        encoding: 'utf8',
        env: {
          ...process.env,
          PATH: `${temporary}:${process.env.PATH}`,
          GITHUB_OUTPUT: output,
          IMAGE_NAME: imageName,
          IMAGE_TAG: sha,
          PUSH_COUNT: pushCount,
          DOCKER_LOG: dockerLog,
          SLEEP_LOG: sleepLog,
          INSPECT_OUTPUT: `${imageName}@${validDigest}\\n`,
          ...envOverrides
        }
      });
      return {
        ...result,
        output: fs.existsSync(output) ? fs.readFileSync(output, 'utf8').trim() : '',
        attempts: fs.existsSync(pushCount) ? Number(fs.readFileSync(pushCount, 'utf8')) : 0,
        sleeps: fs.existsSync(sleepLog)
          ? fs.readFileSync(sleepLog, 'utf8').trim().split('\n').filter(Boolean)
          : [],
        dockerLog: fs.existsSync(dockerLog) ? fs.readFileSync(dockerLog, 'utf8') : ''
      };
    };

    // Direct success pushes once with no backoff and emits the validated sha256 digest
    const direct = runStep();
    assert.equal(direct.status, 0, direct.stderr);
    assert.equal(direct.attempts, 1);
    assert.deepEqual(direct.sleeps, []);
    assert.equal(direct.output, `digest=${validDigest}`);

    // Transient unknown blob failures recover with progressive backoff and emit the matching sha256 digest
    const recovered = runStep({
      FAIL_PUSHES: '3',
      INSPECT_OUTPUT: `other.registry/home@${otherDigest}\\n${imageName}@${validDigest}\\n`
    });
    assert.equal(recovered.status, 0, recovered.stderr);
    assert.equal(recovered.attempts, 4);
    assert.deepEqual(recovered.sleeps, ['5', '15', '30']);
    assert.equal(recovered.output, `digest=${validDigest}`);

    // Persistent push failures exit non-zero after 4 attempts without inspecting or writing output
    const exhausted = runStep({ FAIL_PUSHES: '9' });
    assert.notEqual(exhausted.status, 0);
    assert.equal(exhausted.attempts, 4);
    assert.deepEqual(exhausted.sleeps, ['5', '15', '30']);
    assert.equal(exhausted.output, '');
    assert.doesNotMatch(exhausted.dockerLog, /^inspect /m);

    // Failed tag, failed inspect, missing repo match, and malformed digests never emit output
    for (const badCase of [
      { TAG_EXIT: '1' },
      { INSPECT_EXIT: '1' },
      { INSPECT_OUTPUT: '' },
      { INSPECT_OUTPUT: `other.registry/home@${validDigest}\\n` },
      { INSPECT_OUTPUT: `${imageName}@sha256:not-a-digest\\n` },
      { INSPECT_OUTPUT: `${imageName}@sha256:${'A'.repeat(64)}\\n` }
    ]) {
      const failed = runStep(badCase);
      assert.notEqual(failed.status, 0);
      assert.equal(failed.output, '');
    }
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
});

test('production pins search to the deployed revision and isolates notification failures', () => {
  const workflow = require('js-yaml').load(
    fs.readFileSync(path.join(ROOT, '.github/workflows/fastgpt-home-image.yml'), 'utf8')
  );
  const job = workflow.jobs['build-fastgpt-landingpage-images'];
  assert.equal(
    job.if,
    "github.repository == 'labring/fastgpt-home' && github.ref == 'refs/heads/main'"
  );
  assert.deepEqual(workflow.on.push.branches, ['main']);
  assert.equal(workflow.concurrency['cancel-in-progress'], false);
  const step = job.steps.find((step) => step.id === 'cn_deploy');
  assert.equal(step.env.IMAGE_DIGEST, '${{ steps.build.outputs.digest }}');
  assert.ok(!step['continue-on-error']);
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'release-rollout-'));
  const output = path.join(temporary, 'summary');
  const digest = `sha256:${'a'.repeat(64)}`;
  try {
    fs.writeFileSync(
      path.join(temporary, 'kubectl'),
      `#!/bin/bash
set -eu
[[ -s "$KUBECONFIG" && -z "\${BAIDU_PUSH_TOKEN:-}" ]]
if [[ "$1" == get ]]; then
  [[ "$2 $3 $4" == "deployment/fastgpt-home -o jsonpath={.metadata.uid}:{.metadata.generation}" ]]
  echo home:1
  exit 0
fi
[[ "$1 $2 $3" == "set image deployment/fastgpt-home" ]]
[[ "$4" == "fastgpt-home=$IMAGE_NAME@${digest}" ]]
[[ "$5" == "-o" && "$6" == 'jsonpath={.metadata.uid}:{.metadata.generation}' ]]
if [[ "$MODE" == fail ]]; then exit 7; fi
if [[ "$MODE" != unchanged ]]; then echo home:2; fi
`,
      { mode: 0o755 }
    );
    fs.writeFileSync(
      path.join(temporary, 'node'),
      `#!/bin/bash
[[ "$BAIDU_PUSH_TOKEN" == test ]] || exit 8
echo "$@"
exit 9
`,
      { mode: 0o755 }
    );
    for (const [mode, expectedStatus, target] of [
      ['invalid', 1],
      ['fail', 7],
      ['changed', 0, 'home:2'],
      ['unchanged', 0, 'home:1']
    ]) {
      fs.rmSync(output, { force: true });
      const result = spawnSync('bash', ['-c', step.run], {
        encoding: 'utf8',
        env: {
          ...process.env,
          PATH: `${temporary}:${process.env.PATH}`,
          GITHUB_STEP_SUMMARY: output,
          RUNNER_TEMP: temporary,
          MODE: mode,
          KUBE_CONFIG: Buffer.from('test configuration').toString('base64'),
          BAIDU_PUSH_TOKEN: 'test',
          IMAGE_NAME: workflow.env.IMAGE_NAME,
          IMAGE_DIGEST: mode === 'invalid' ? 'latest' : digest
        }
      });
      assert.equal(result.status, expectedStatus, result.stderr);
      if (!target) assert.ok(!fs.existsSync(output));
      else {
        assert.match(result.stdout, /::warning::/);
        assert.equal(
          fs.readFileSync(output, 'utf8').trim(),
          `scripts/notify-cn-search.js ${target} ${temporary}/indexnow-cn-before.json .release-artifacts/site/cn-configured/payload/out`
        );
      }
    }
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
});

test('release plans retain content gates and schedule each required check once', () => {
  const sourceIds = getSourceExecutionOrder();
  assert.equal(new Set(sourceIds).size, sourceIds.length);
  assert(!sourceIds.some((id) => id.includes('regression') || id.startsWith('week08.')));
  for (const id of ['faq-route-registry.source', 'guide-release.source', 'guide-g2-release.source'])
    assert(!sourceIds.includes(id), id);
  for (const id of [
    'content-collections.source',
    'technical-content.source',
    'content-hygiene.source',
    'guide-content.source',
    'faq-routes.source'
  ])
    assert(sourceIds.includes(id), id);
  for (const variant of ['cn', 'io', 'preview']) {
    const variantIds = getVariantExecutionOrder(variant);
    assert.equal(new Set(variantIds).size, variantIds.length);
    assert.equal(variantIds[0], 'variant.build');
    assert(variantIds.includes('guide.export'));
    assert(variantIds.includes('content-hygiene.html'));
    assert(!variantIds.includes('guide-content.source'));
    assert(!variantIds.includes('case-only.http'));
    assert.equal(variantIds.includes('faq.export-cardinality'), variant === 'preview');
    assert.equal(variantIds.includes('faq-seo-graph.html'), variant !== 'preview');
    assert.equal(variantIds.includes('url-alias.blackbox'), variant !== 'preview');
  }
});

test('development regressions and historical acceptance remain callable on demand', () => {
  for (const command of [
    'verify:release-regression',
    'verify:site-artifact',
    'verify:case-only-regression',
    'verify:guide-release',
    'verify:guide-g2-release',
    'verify:guide-import-regression',
    'verify:consultation-attribution'
  ])
    assert.equal(typeof packageJson.scripts[command], 'string', command);
});

test('release coordinator accepts the preview Site Variant', () => {
  assert.deepEqual(parseReleaseArgs(['--variant', 'preview']), {
    sourceOnly: false,
    keepArtifacts: false,

    variant: 'preview'
  });
});

test('release records retain command results, duration, and rollback inventory', () => {
  const record = createReleaseRecord({ sourceOnly: true });
  assert(Array.isArray(record.rollback.inventory));
  recordStep(
    record,
    'technical-content.source',
    'Technical content',
    'node scripts/verify-technical-content.js',
    undefined,
    'passed',
    'Technical content verified: 4007 pages',
    undefined,
    123
  );
  assert.equal(record.commands.at(-1).status, 'passed');
  assert.equal(record.commands.at(-1).durationMs, 123);
  assert.equal(record.commands.at(-1).output, 'Technical content verified: 4007 pages');
  finalizeReleaseRecord(record, [], { sourceOnly: true });
  assert.equal(record.status, 'source-verified');
  recordStep(
    record,
    'variant.build',
    'Build CN',
    'npm run build',
    'cn',
    'passed',
    'Built',
    undefined,
    456
  );
  recordVariantOutcome(record, 'cn', [], 1);
  assert.equal(record.variants[0].buildDurationMs, 456);
  finalizeReleaseRecord(record, [], {});
  assert.equal(record.status, 'export-verified');
  finalizeReleaseRecord(
    record,
    [{ id: 'url-alias.artifacts', variant: 'cn', output: 'Corrupt map' }],
    {}
  );
  assert.equal(record.status, 'failed');
  assert.equal(record.variants[0].outcome, 'failed');
});

test('preview release gates skip production-only FAQ artifacts', () => {
  const previewIds = getVariantSteps('preview').map((step) => step.id);
  const cnIds = getVariantSteps('cn').map((step) => step.id);

  assert(previewIds.includes('i18n-seo.export'));
  assert.equal(previewIds.includes('faq-metadata.html'), false);
  assert.equal(previewIds.includes('faq-seo-graph.html'), false);
  assert.equal(previewIds.includes('url-alias.blackbox'), false);
  assert(cnIds.includes('faq-metadata.html'));
  assert(cnIds.includes('faq-seo-graph.html'));
});

test('IO release validates the Worker artifact while other variants keep their publication paths', () => {
  assert.equal(
    packageJson.scripts['verify:worker-release'],
    'node scripts/verify-worker-release.js'
  );
  assert.equal(
    packageJson.scripts['verify:worker-release-regression'],
    'node --test scripts/verify-worker-release.test.js'
  );
  assert(
    getVariantSteps('io').some((step) => step.id === 'worker.release'),
    'IO export verification must run the Wrangler Worker gate'
  );
  assert.equal(
    getVariantSteps('cn').some((step) => step.id === 'worker.release'),
    false
  );
  assert.equal(
    getVariantSteps('preview').some((step) => step.id === 'worker.release'),
    false
  );
});

test('release source checks run content hygiene first and block dirty published Markdown', () => {
  assert.equal(
    packageJson.scripts['verify:content-hygiene'],
    'node scripts/verify-content-hygiene.js --mode source'
  );
  assert.equal(
    packageJson.scripts['verify:content-hygiene-regression'],
    'node --test scripts/verify-content-hygiene.test.js'
  );
  assert.equal(
    packageJson.scripts.prebuild,
    'node scripts/prepare-build.js && node scripts/generate-robots.js && node scripts/generate-llms.js'
  );

  const sourceOrder = getSourceExecutionOrder();
  assert(sourceOrder.indexOf('content-hygiene.source') < sourceOrder.indexOf('typescript.source'));

  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'fastgpt-release-hygiene-'));
  const fixtureRoot = path.join(temporaryRoot, 'repo');
  try {
    fs.cpSync(ROOT, fixtureRoot, {
      recursive: true,
      filter: (source) =>
        !['.git', '.codegraph', '.next', 'node_modules', 'out', '.release-artifacts'].includes(
          path.basename(source)
        )
    });
    const dirtyPath = path.join(
      fixtureRoot,
      'src/content/guides/temporary-content-hygiene-dirty.md'
    );
    fs.writeFileSync(dirtyPath, '# Temporary fixture\n\nFact Source: internal KB\n');
    fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(fixtureRoot, 'node_modules'), 'dir');
    const buildInfoPath = path.join(fixtureRoot, 'tsconfig.tsbuildinfo');
    // 显式创建 fixture，避免依赖仓库实际产物（该文件已加入 gitignore，干净 CI 中不存在）。
    fs.writeFileSync(buildInfoPath, 'build-info-fixture-bytes');
    const buildInfoBefore = fs.readFileSync(buildInfoPath);
    const result = runSourceBoundary(fixtureRoot, 'scripts/verify-content-hygiene.js');
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, /content hygiene source verification/);
    assert.match(result.stderr, /temporary-content-hygiene-dirty\.md/);
    assert.deepEqual(fs.readFileSync(buildInfoPath), buildInfoBefore);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('contact animations load GSAP only after the client mounts', () => {
  const source = fs.readFileSync(path.join(ROOT, 'src/components/contact/ContactPage.tsx'), 'utf8');

  assert.doesNotMatch(
    source,
    /^import .* from ['"](?:@gsap\/react|gsap(?:\/ScrollTrigger)?)['"];$/m
  );
  assert.match(source, /import\('gsap'\)/);
  assert.match(source, /import\('gsap\/ScrollTrigger'\)/);
  assert(source.indexOf('gsapRuntime.registerPlugin') > source.indexOf('useEffect('));
  assert.match(source, /context\?\.revert\(\)/);
});

test('root layout keeps the retired consultation modal out of initial JavaScript', () => {
  const layout = fs.readFileSync(path.join(ROOT, 'src/app/layout.tsx'), 'utf8');

  assert.doesNotMatch(layout, /ConsultationProvider/);
  assert.equal(
    fs.existsSync(path.join(ROOT, 'src/components/contact/ConsultationProvider.tsx')),
    false
  );
});

test('retired consultation modal dependencies and APIs stay removed', () => {
  const consultation = fs.readFileSync(path.join(ROOT, 'src/lib/consultation.ts'), 'utf8');
  const contactForm = fs.readFileSync(
    path.join(ROOT, 'src/components/contact/ContactForm.tsx'),
    'utf8'
  );

  assert.equal(packageJson.dependencies?.['@gsap/react'], undefined);
  assert.equal(packageJson.devDependencies?.['@gsap/react'], undefined);
  assert.equal(packageLock.packages?.['node_modules/@gsap/react'], undefined);
  assert.equal(fs.existsSync(path.join(ROOT, 'src/components/contact/dialogCopy.ts')), false);
  assert.doesNotMatch(consultation, /\bgetLocaleFromPathname\b/);
  assert.doesNotMatch(contactForm, /\bonDone\b/);
});

test('release build and workflow wiring preserve source hygiene while enforcing completed HTML exports', () => {
  const verificationWorkflow = fs.readFileSync(
    path.join(ROOT, '.github/workflows/guide-release-verification.yml'),
    'utf8'
  );

  assert.equal(packageJson.scripts.prebuild.split(' && ')[0], 'node scripts/prepare-build.js');
  assert.equal(
    packageJson.scripts['verify:content-hygiene-html'],
    'node scripts/verify-content-hygiene.js --mode html --root out'
  );
  assert.equal(
    packageJson.scripts.build,
    'next build --webpack && node scripts/split-sitemap.js && node scripts/clean-locale-output.js && node scripts/clean-faq-rsc.js && node scripts/fix-html-lang.js && npm run generate:blog-pagefind'
  );
  assert.equal(
    packageJson.scripts['generate:blog-pagefind'],
    "pagefind --site out --output-subdir pagefind/blog --glob '**/*/blog/**/*.html'"
  );
  assert(getSourceExecutionOrder().includes('typescript.source'));
  const workflow = require('js-yaml').load(verificationWorkflow);
  assert.equal(Object.hasOwn(workflow.on, 'pull_request'), false);
  assert.equal(workflow.on.workflow_run, undefined);
  assert(workflow.on.workflow_dispatch !== undefined || Object.hasOwn(workflow.on, 'workflow_dispatch'));

  // The shared source record pins the producing toolchain, so consumers must not re-resolve 24.
  assert.equal(workflow.jobs.source.outputs.node, '${{ steps.node.outputs.version }}');
  const verifyNode = workflow.jobs.verify.steps.find((step) =>
    String(step.uses).startsWith('actions/setup-node')
  );
  assert.equal(verifyNode.with['node-version'], '${{ needs.source.outputs.node }}');
});

test('P1 successful evidence keeps the emitted KiB measurement', () => {
  const output =
    'P1 verification passed for https://fastgpt.io: 259.8 KiB initial JavaScript gzip\n';
  assert.equal(extractP1SuccessMeasurement(output), '259.8 KiB initial JavaScript gzip');
  assert.equal(extractP1SuccessMeasurement('P1 verification passed'), undefined);
});

test('release variants inherit shared configuration and isolate site overrides', () => {
  const baseEnv = {
    NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.com',
    CN_NEXT_PUBLIC_USER_URL: 'https://cloud.fastgpt.cn',
    CN_NEXT_PUBLIC_FILING_ADDRESS: 'CN filing',
    IO_NEXT_PUBLIC_ATTRIBUTION_COOKIE_DOMAIN: '.fastgpt.io',
    CN_NEXT_PUBLIC_HOME_URL: 'https://untrusted.example.com'
  };
  for (const variant of ['cn', 'io', 'preview']) {
    const env = variantEnvironment(variant, baseEnv);
    assert.equal(env.NEXT_PUBLIC_CRM_API_URL, baseEnv.NEXT_PUBLIC_CRM_API_URL);
    assert.equal(env.NEXT_PUBLIC_SITE_VARIANT, variant);
    assert.equal(env.NEXT_PUBLIC_HOME_URL, `https://fastgpt.${variant === 'cn' ? 'cn' : 'io'}`);
    assert.equal(env.NEXT_PUBLIC_FILING_ADDRESS, variant === 'cn' ? 'CN filing' : undefined);
    assert.equal(
      env.NEXT_PUBLIC_USER_URL,
      variant === 'cn' ? 'https://cloud.fastgpt.cn' : undefined
    );
    assert.equal(
      env.NEXT_PUBLIC_ATTRIBUTION_COOKIE_DOMAIN,
      variant === 'io' ? '.fastgpt.io' : undefined
    );
  }
});

test('P1 budget failures remain aggregate failures and add a separate baseline advisory', () => {
  const failures = [
    failure('P1 HTML verification (io)', 'Initial JavaScript is 267.0 KiB gzip, budget is 261 KiB')
  ];
  const original = structuredClone(failures);
  const advisories = [];

  appendP1HistoricalBaselineAdvisories(failures, 0, advisories);

  assert.deepEqual(failures, original);
  assert.equal(advisories.length, 1);
  assert.match(advisories[0].output, /c77cf48/);
  assert.match(advisories[0].output, /266\.9 KiB/);
  assert.match(advisories[0].output, /\+0\.1 KiB/);
  assert.match(advisories[0].output, /261 KiB/);
  assert.equal(advisories[0].command, original[0].command);
  assert.equal(advisories[0].variant, 'io');
});

test('unrelated failures retain order and do not create baseline advisories', () => {
  const failures = [
    failure('P0 HTML verification (io)', 'header mismatch'),
    failure('P2 HTML verification (cn)', 'canonical mismatch', 'cn')
  ];
  const original = structuredClone(failures);
  const advisories = [];

  appendP1HistoricalBaselineAdvisories(failures, 0, advisories);

  assert.deepEqual(failures, original);
  assert.deepEqual(advisories, []);
});

test('owner expectation sets use published owner route keys and source data', () => {
  const io = buildOwnerExpectationSet('io');
  const cn = buildOwnerExpectationSet('cn');

  assert.equal(io.length, 1400);
  assert.equal(cn.length, 1490);
  assert(io.every((record) => record.variant === 'io' && record.routeKey === record.canonicalSlug));
  assert(
    cn.every(
      (record) => record.variant === 'cn' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(record.routeKey)
    )
  );

  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'src/faq/generated-en-route-registry.json'), 'utf8')
  );
  const registryIds = new Set(registry.records.map((record) => record.contentId));
  const chineseOnly = cn.find((record) => !registryIds.has(record.contentId));
  assert(
    chineseOnly,
    'Expected a Chinese-only published FAQ record absent from the English route registry'
  );
  for (const field of ['Title', 'Description', 'Keywords', 'Question', 'Answers']) {
    assert.equal(
      typeof chineseOnly[field],
      'string',
      `Chinese-only ${field} must come from authored data`
    );
    assert(chineseOnly[field].length > 0, `Chinese-only ${field} must be populated`);
  }
});

const ioExpectations = buildOwnerExpectationSet('io');
const caseInsensitiveFixtureSkip =
  !isCaseSensitiveFilesystem() && hasCaseInsensitiveRouteCollision(ioExpectations);

test(
  'metadata HTML CLI reuses one loaded source context across every io fixture',
  {
    skip:
      caseInsensitiveFixtureSkip &&
      'io route keys require a case-sensitive filesystem; CI runs this regression on a compatible host'
  },
  () => {
    const temporaryDir = fs.mkdtempSync(path.join(path.dirname(ROOT), 'fastgpt-faq-metadata-'));
    const preservedOutDir = path.join(temporaryDir, 'out');
    const readCounterPath = path.join(temporaryDir, 'read-counter.js');
    let preservedOut = false;

    try {
      if (fs.existsSync(OUT_DIR)) {
        fs.renameSync(OUT_DIR, preservedOutDir);
        preservedOut = true;
      }
      fs.mkdirSync(OUT_DIR, { recursive: true });
      for (const record of ioExpectations) writeFaqFixture(record);

      const artifactPath = path.join(ROOT, 'src/faq/generated-en-metadata.json');
      fs.writeFileSync(
        readCounterPath,
        [
          "const fs = require('node:fs');",
          "const path = require('node:path');",
          `const artifactPath = ${JSON.stringify(artifactPath)};`,
          'const readFileSync = fs.readFileSync;',
          'let artifactReads = 0;',
          'fs.readFileSync = function readFileSyncWithCounter(file, ...args) {',
          '  if (path.resolve(String(file)) === artifactPath) artifactReads += 1;',
          '  return readFileSync.call(this, file, ...args);',
          '};',
          "process.on('exit', () => {",
          '  if (artifactReads !== 1) {',
          '    process.stderr.write(`[faq-metadata] expected one approved-artifact read, received ${artifactReads}\\n`);',
          '    process.exitCode = 1;',
          '  }',
          '});'
        ].join('\n')
      );

      const result = spawnSync(
        process.execPath,
        [
          '--require',
          readCounterPath,
          'scripts/verify-faq-metadata.js',
          '--html',
          '--variant',
          'io'
        ],
        { cwd: ROOT, encoding: 'utf8' }
      );
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /io, 1400 FAQ pages/);
    } finally {
      fs.rmSync(OUT_DIR, { recursive: true, force: true });
      if (preservedOut) fs.renameSync(preservedOutDir, OUT_DIR);
      fs.rmSync(temporaryDir, { recursive: true, force: true });
    }
  }
);

test('metadata CLI arguments are explicit and HTML-scoped', () => {
  assert.deepEqual(parseArgs([], { NEXT_PUBLIC_SITE_VARIANT: 'cn' }), {
    html: false,
    variant: undefined
  });
  assert.deepEqual(parseArgs(['--html', '--variant', 'io']), { html: true, variant: 'io' });
  assert.deepEqual(parseArgs(['--html'], { NEXT_PUBLIC_SITE_VARIANT: 'cn' }), {
    html: true,
    variant: 'cn'
  });
  for (const argv of [
    ['--variant', 'io'],
    ['--html', '--variant'],
    ['--html', '--variant', 'fr'],
    ['--unexpected']
  ]) {
    assert.throws(() => parseArgs(argv), /--html|--variant|Unknown argument/);
  }
});

test('requiring the metadata verifier is silent and side-effect free', () => {
  const result = spawnSync(
    process.execPath,
    ['-e', "require('./scripts/verify-faq-metadata.js')"],
    {
      cwd: ROOT,
      encoding: 'utf8'
    }
  );
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '');
});
