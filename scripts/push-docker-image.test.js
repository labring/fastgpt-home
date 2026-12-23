const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const yaml = require('js-yaml');

const ROOT = path.resolve(__dirname, '..');
const SCRIPT_PATH = path.join(ROOT, 'scripts/push-docker-image.js');
const WORKFLOW_PATH = path.join(ROOT, '.github/workflows/fastgpt-home-image.yml');
const SAMPLE_SHA = 'eff9b5aa53207e98dfaa577e8eb1c2a1fc407455';
const SAMPLE_REPO = 'ghcr.io/labring/fastgpt-home';
const SAMPLE_REF = `${SAMPLE_REPO}:${SAMPLE_SHA}`;
const VALID_DIGEST = `sha256:${'b'.repeat(64)}`;
const OTHER_DIGEST = `sha256:${'c'.repeat(64)}`;

function createFakeDocker(dir) {
  const dockerPath = path.join(dir, 'docker');
  fs.writeFileSync(
    dockerPath,
    `#!/bin/bash
set -euo pipefail
printf '%s\\n' "$*" >> "$FAKE_DOCKER_LOG"
case "$1" in
  tag)
    if [[ "\${FAKE_TAG_EXIT:-0}" != "0" ]]; then
      echo "No such image: $2" >&2
      exit "$FAKE_TAG_EXIT"
    fi
    exit 0
    ;;
  push)
    count=0
    if [[ -f "$FAKE_PUSH_COUNT" ]]; then
      count="$(cat "$FAKE_PUSH_COUNT")"
    fi
    count=$((count + 1))
    printf '%s' "$count" > "$FAKE_PUSH_COUNT"
    echo "The push refers to repository [\${2%:*}]"
    if [[ "$count" -le "\${FAKE_FAIL_COUNT:-0}" ]]; then
      echo "eac6a4c6b940: Pushed"
      echo "unknown blob" >&2
      exit 1
    fi
    echo "\${2##*:}: digest: \${FAKE_DIGEST_OUT:-${VALID_DIGEST}} size: 4700"
    exit 0
    ;;
  inspect)
    if [[ "\${FAKE_INSPECT_EXIT:-0}" != "0" ]]; then
      echo "inspect failed" >&2
      exit "$FAKE_INSPECT_EXIT"
    fi
    printf '%s\\n' "\${FAKE_REPO_DIGESTS:-[\\"${SAMPLE_REPO}@${VALID_DIGEST}\\"]}"
    exit 0
    ;;
  *)
    echo "Unexpected docker subcommand: $1" >&2
    exit 2
    ;;
esac
`,
    { mode: 0o755 }
  );
  return dockerPath;
}

test('parseImageRef and parseArgs accept valid inputs and reject malformed arguments', () => {
  const {
    DEFAULT_BACKOFF_MS,
    DEFAULT_MAX_ATTEMPTS,
    parseArgs,
    parseImageRef
  } = require('./push-docker-image');

  assert.deepEqual(parseImageRef(SAMPLE_REF), {
    imageRef: SAMPLE_REF,
    repository: SAMPLE_REPO,
    tag: SAMPLE_SHA
  });
  assert.deepEqual(parseImageRef('localhost:5000/labring/fastgpt-home:v1'), {
    imageRef: 'localhost:5000/labring/fastgpt-home:v1',
    repository: 'localhost:5000/labring/fastgpt-home',
    tag: 'v1'
  });

  for (const invalid of [
    '',
    '   ',
    SAMPLE_REPO,
    `${SAMPLE_REPO}:`,
    ':tag',
    'localhost:5000/labring/fastgpt-home',
    `${SAMPLE_REPO}@${VALID_DIGEST}`,
    `${SAMPLE_REF}:extra`,
    `${SAMPLE_REF} extra`,
    `${SAMPLE_REF}\n`,
    '-flag:tag',
    `/${SAMPLE_REF}`,
    `${SAMPLE_REPO}/:tag`
  ]) {
    assert.throws(() => parseImageRef(invalid), /image reference/i, `Expected rejection: ${invalid}`);
  }

  assert.deepEqual(parseArgs([SAMPLE_REF]), {
    imageRef: SAMPLE_REF,
    repository: SAMPLE_REPO,
    tag: SAMPLE_SHA,
    maxAttempts: DEFAULT_MAX_ATTEMPTS,
    backoffMs: DEFAULT_BACKOFF_MS
  });
  assert.equal(DEFAULT_MAX_ATTEMPTS, 4);
  assert.deepEqual(DEFAULT_BACKOFF_MS, [5_000, 15_000, 30_000]);

  assert.deepEqual(parseArgs([SAMPLE_REF, '--max-attempts', '3', '--backoff-ms', '0,100,250']), {
    imageRef: SAMPLE_REF,
    repository: SAMPLE_REPO,
    tag: SAMPLE_SHA,
    maxAttempts: 3,
    backoffMs: [0, 100, 250]
  });

  for (const badArgv of [
    [],
    [SAMPLE_REF, 'extra:tag'],
    [SAMPLE_REF, '--unknown'],
    [SAMPLE_REF, '--max-attempts'],
    [SAMPLE_REF, '--max-attempts', '0'],
    [SAMPLE_REF, '--max-attempts', '-1'],
    [SAMPLE_REF, '--max-attempts', '1.5'],
    [SAMPLE_REF, '--max-attempts', '3x'],
    [SAMPLE_REF, '--backoff-ms'],
    [SAMPLE_REF, '--backoff-ms', ''],
    [SAMPLE_REF, '--backoff-ms', '-5'],
    [SAMPLE_REF, '--backoff-ms', '100,'],
    [SAMPLE_REF, '--backoff-ms', '100,abc'],
    ['--max-attempts', '2']
  ]) {
    assert.throws(() => parseArgs(badArgv), /--max-attempts|--backoff-ms|Unknown|Expected|image reference/i);
  }
});

test('extractRepoDigest selects the matching repository sha256 digest and rejects invalid outputs', () => {
  const { extractRepoDigest } = require('./push-docker-image');

  assert.equal(extractRepoDigest(JSON.stringify([`${SAMPLE_REPO}@${VALID_DIGEST}`]), SAMPLE_REPO), VALID_DIGEST);
  assert.equal(
    extractRepoDigest(
      JSON.stringify([`other.registry/app@${OTHER_DIGEST}`, `${SAMPLE_REPO}@${VALID_DIGEST}`]),
      SAMPLE_REPO
    ),
    VALID_DIGEST
  );
  assert.equal(
    extractRepoDigest(
      JSON.stringify([`${SAMPLE_REPO}@${VALID_DIGEST}`, `${SAMPLE_REPO}@${VALID_DIGEST}`]),
      SAMPLE_REPO
    ),
    VALID_DIGEST
  );

  for (const invalid of [
    '',
    'not-json',
    'null',
    '{}',
    '[]',
    JSON.stringify([`other.registry/app@${VALID_DIGEST}`]),
    JSON.stringify([`${SAMPLE_REPO}@sha256:${'A'.repeat(64)}`]),
    JSON.stringify([`${SAMPLE_REPO}@sha256:1234`]),
    JSON.stringify([`${SAMPLE_REPO}@latest`]),
    JSON.stringify([`${SAMPLE_REPO}@${VALID_DIGEST}`, `${SAMPLE_REPO}@${OTHER_DIGEST}`])
  ]) {
    assert.throws(() => extractRepoDigest(invalid, SAMPLE_REPO), /digest/i, `Expected rejection: ${invalid}`);
  }
});

test('pushDockerImage retries transient push failures with progressive backoff and stops at maxAttempts', async () => {
  const { pushDockerImage } = require('./push-docker-image');

  // Transient failures across attempts 1..3 recover on attempt 4 with default [5000, 15000, 30000] backoff
  const calls = [];
  const sleeps = [];
  const logs = [];
  let pushAttempt = 0;
  const recovered = await pushDockerImage({
    imageRef: SAMPLE_REF,
    runDocker: async (args) => {
      calls.push(args);
      if (args[0] === 'push') {
        pushAttempt += 1;
        return pushAttempt < 4 ? { code: 1, signal: null, stdout: '' } : { code: 0, signal: null, stdout: '' };
      }
      return {
        code: 0,
        signal: null,
        stdout: JSON.stringify([`${SAMPLE_REPO}@${VALID_DIGEST}`])
      };
    },
    sleep: async (ms) => {
      sleeps.push(ms);
    },
    log: (line) => logs.push(line)
  });
  assert.equal(recovered, VALID_DIGEST);
  assert.deepEqual(sleeps, [5_000, 15_000, 30_000]);
  assert.equal(calls.filter((args) => args[0] === 'push').length, 4);
  assert.equal(calls.filter((args) => args[0] === 'inspect').length, 1);
  assert.equal(logs.length, 3);

  // Persistent failures exhaust maxAttempts and do not inspect
  const persistentCalls = [];
  const persistentSleeps = [];
  await assert.rejects(
    pushDockerImage({
      imageRef: SAMPLE_REF,
      maxAttempts: 4,
      runDocker: async (args) => {
        persistentCalls.push(args);
        return { code: 1, signal: null, stdout: '' };
      },
      sleep: async (ms) => {
        persistentSleeps.push(ms);
      },
      log: () => {}
    }),
    /4 attempts/i
  );
  assert.deepEqual(persistentSleeps, [5_000, 15_000, 30_000]);
  assert.equal(persistentCalls.filter((args) => args[0] === 'push').length, 4);
  assert.equal(persistentCalls.filter((args) => args[0] === 'inspect').length, 0);

  // Signal termination is retried and backoff clamps to the final configured delay
  const clampedSleeps = [];
  let signalAttempt = 0;
  const signalRecovered = await pushDockerImage({
    imageRef: SAMPLE_REF,
    maxAttempts: 5,
    backoffMs: [100, 250],
    runDocker: async (args) => {
      if (args[0] === 'push') {
        signalAttempt += 1;
        return signalAttempt < 5
          ? { code: null, signal: 'SIGTERM', stdout: '' }
          : { code: 0, signal: null, stdout: '' };
      }
      return { code: 0, signal: null, stdout: JSON.stringify([`${SAMPLE_REPO}@${VALID_DIGEST}`]) };
    },
    sleep: async (ms) => {
      clampedSleeps.push(ms);
    },
    log: () => {}
  });
  assert.equal(signalRecovered, VALID_DIGEST);
  assert.deepEqual(clampedSleeps, [100, 250, 250, 250]);

  // Spawn error (e.g. missing docker binary) aborts immediately without sleeping
  const spawnErrorSleeps = [];
  await assert.rejects(
    pushDockerImage({
      imageRef: SAMPLE_REF,
      runDocker: async () => {
        const error = new Error('spawn docker ENOENT');
        error.code = 'ENOENT';
        throw error;
      },
      sleep: async (ms) => {
        spawnErrorSleeps.push(ms);
      },
      log: () => {}
    }),
    /ENOENT/
  );
  assert.deepEqual(spawnErrorSleeps, []);

  // Inspect failure after a successful push fails immediately without re-pushing
  const inspectFailCalls = [];
  await assert.rejects(
    pushDockerImage({
      imageRef: SAMPLE_REF,
      runDocker: async (args) => {
        inspectFailCalls.push(args);
        if (args[0] === 'push') return { code: 0, signal: null, stdout: '' };
        return { code: 0, signal: null, stdout: '[]' };
      },
      sleep: async () => {
        assert.fail('Should not sleep after inspect failure');
      },
      log: () => {}
    }),
    /digest/i
  );
  assert.equal(inspectFailCalls.filter((args) => args[0] === 'push').length, 1);
  assert.equal(inspectFailCalls.filter((args) => args[0] === 'inspect').length, 1);
});

test('CLI subprocess recovers from transient push failures, isolates stdout, and exits non-zero on exhaustion', (t) => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fastgpt-push-cli-'));
  t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));
  createFakeDocker(tempDir);

  const runCli = (extraArgs, extraEnv = {}) => {
    const pushCountFile = path.join(tempDir, `count-${Math.random().toString(16).slice(2)}`);
    const dockerLogFile = path.join(tempDir, `log-${Math.random().toString(16).slice(2)}`);
    const result = spawnSync(process.execPath, [SCRIPT_PATH, ...extraArgs], {
      cwd: ROOT,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${tempDir}${path.delimiter}${process.env.PATH}`,
        FAKE_PUSH_COUNT: pushCountFile,
        FAKE_DOCKER_LOG: dockerLogFile,
        ...extraEnv
      }
    });
    const attempts = fs.existsSync(pushCountFile)
      ? Number(fs.readFileSync(pushCountFile, 'utf8'))
      : 0;
    const log = fs.existsSync(dockerLogFile) ? fs.readFileSync(dockerLogFile, 'utf8') : '';
    return { ...result, attempts, log };
  };

  // (a) Transient unknown blob failure followed by success returns exit 0 and clean sha256 stdout
  const transient = runCli([SAMPLE_REF, '--max-attempts', '3', '--backoff-ms', '0,0'], {
    FAKE_FAIL_COUNT: '1'
  });
  assert.equal(transient.status, 0, transient.stderr);
  assert.equal(transient.stdout, `${VALID_DIGEST}\n`);
  assert.equal(transient.attempts, 2);
  assert.match(transient.stderr, /unknown blob/);
  assert.match(transient.stderr, /retrying/i);

  // (b) Persistent failures exit non-zero after configured max attempts with empty stdout
  const persistent = runCli([SAMPLE_REF, '--max-attempts', '3', '--backoff-ms', '0,0'], {
    FAKE_FAIL_COUNT: '9'
  });
  assert.notEqual(persistent.status, 0);
  assert.equal(persistent.stdout, '');
  assert.equal(persistent.attempts, 3);
  assert.match(persistent.stderr, /3 attempts/i);

  // Invalid repo digest exits non-zero with empty stdout
  const badDigest = runCli([SAMPLE_REF, '--max-attempts', '3', '--backoff-ms', '0,0'], {
    FAKE_FAIL_COUNT: '0',
    FAKE_REPO_DIGESTS: JSON.stringify([`${SAMPLE_REPO}@sha256:not-a-digest`])
  });
  assert.notEqual(badDigest.status, 0);
  assert.equal(badDigest.stdout, '');
  assert.equal(badDigest.attempts, 1);

  // Invalid arguments fail without invoking docker
  const badArgs = runCli([SAMPLE_REPO]);
  assert.notEqual(badArgs.status, 0);
  assert.equal(badArgs.stdout, '');
  assert.equal(badArgs.attempts, 0);
  assert.equal(badArgs.log, '');
});

test('China Site workflow push step uses the retry helper and emits a validated sha256 digest before rollout', (t) => {
  const workflow = yaml.load(fs.readFileSync(WORKFLOW_PATH, 'utf8'));
  const steps = workflow.jobs['build-fastgpt-landingpage-images'].steps;
  const loginIndex = steps.findIndex((step) => step.uses === 'docker/login-action@v3');
  const pushIndex = steps.findIndex((step) => step.id === 'build');
  const deployIndex = steps.findIndex((step) => step.id === 'cn_deploy');

  assert.ok(loginIndex >= 0 && pushIndex > loginIndex && deployIndex > pushIndex);
  const pushStep = steps[pushIndex];
  assert.equal(pushStep.name, 'Push the verified Docker image');
  assert.equal(pushStep.env?.IMAGE_TAG, '${{ github.sha }}');
  assert.doesNotMatch(pushStep.run, /\$\{\{/);
  assert.match(pushStep.run, /scripts\/push-docker-image\.js/);
  assert.match(pushStep.run, /\^sha256:\[a-f0-9\]\{64\}\$/);

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fastgpt-push-workflow-'));
  t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));
  createFakeDocker(tempDir);

  const runWorkflowStep = (pathPrefix, extraEnv = {}) => {
    const githubOutput = path.join(tempDir, `output-${Math.random().toString(16).slice(2)}`);
    const pushCountFile = path.join(tempDir, `count-${Math.random().toString(16).slice(2)}`);
    const dockerLogFile = path.join(tempDir, `log-${Math.random().toString(16).slice(2)}`);
    const result = spawnSync('bash', ['-c', pushStep.run], {
      cwd: ROOT,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${pathPrefix}${path.delimiter}${process.env.PATH}`,
        GITHUB_OUTPUT: githubOutput,
        IMAGE_NAME: workflow.env.IMAGE_NAME,
        IMAGE_TAG: SAMPLE_SHA,
        FAKE_PUSH_COUNT: pushCountFile,
        FAKE_DOCKER_LOG: dockerLogFile,
        ...extraEnv
      }
    });
    const output = fs.existsSync(githubOutput) ? fs.readFileSync(githubOutput, 'utf8') : '';
    const dockerLog = fs.existsSync(dockerLogFile) ? fs.readFileSync(dockerLogFile, 'utf8') : '';
    return { ...result, output, dockerLog };
  };

  // End-to-end with real node + fake docker writes validated digest to GITHUB_OUTPUT
  const ok = runWorkflowStep(tempDir);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(ok.output.trim(), `digest=${VALID_DIGEST}`);
  assert.match(ok.dockerLog, new RegExp(`^tag fastgpt-home-verified:${SAMPLE_SHA} ${SAMPLE_REF}$`, 'm'));
  assert.match(ok.dockerLog, new RegExp(`^push ${SAMPLE_REF}$`, 'm'));

  // Missing IMAGE_TAG fails before touching docker or GITHUB_OUTPUT
  const emptyTag = runWorkflowStep(tempDir, { IMAGE_TAG: '' });
  assert.notEqual(emptyTag.status, 0);
  assert.equal(emptyTag.output, '');
  assert.equal(emptyTag.dockerLog, '');

  // Failed docker tag fails before pushing or writing GITHUB_OUTPUT
  const failedTag = runWorkflowStep(tempDir, { FAKE_TAG_EXIT: '1' });
  assert.notEqual(failedTag.status, 0);
  assert.equal(failedTag.output, '');
  assert.doesNotMatch(failedTag.dockerLog, /^push /m);

  // Invalid repo digest prevents writing GITHUB_OUTPUT
  const badDigest = runWorkflowStep(tempDir, {
    FAKE_REPO_DIGESTS: JSON.stringify([`${SAMPLE_REPO}@sha256:invalid`])
  });
  assert.notEqual(badDigest.status, 0);
  assert.equal(badDigest.output, '');

  // Helper failure or malformed stdout prevents writing GITHUB_OUTPUT
  const fakeNodeDir = path.join(tempDir, 'fake-node');
  fs.mkdirSync(fakeNodeDir);
  fs.writeFileSync(
    path.join(fakeNodeDir, 'node'),
    `#!/bin/bash
if [[ "\${FAKE_NODE_MODE:-fail}" == "bad-digest" ]]; then
  echo "latest"
  exit 0
fi
exit 7
`,
    { mode: 0o755 }
  );
  const helperFail = runWorkflowStep(`${fakeNodeDir}${path.delimiter}${tempDir}`, {
    FAKE_NODE_MODE: 'fail'
  });
  assert.equal(helperFail.status, 7);
  assert.equal(helperFail.output, '');

  const helperBadDigest = runWorkflowStep(`${fakeNodeDir}${path.delimiter}${tempDir}`, {
    FAKE_NODE_MODE: 'bad-digest'
  });
  assert.notEqual(helperBadDigest.status, 0);
  assert.equal(helperBadDigest.output, '');
});
