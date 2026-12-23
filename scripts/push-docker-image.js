#!/usr/bin/env node

const { spawn } = require('node:child_process');
const { setTimeout } = require('node:timers/promises');

const DEFAULT_MAX_ATTEMPTS = 4;
const DEFAULT_BACKOFF_MS = Object.freeze([5_000, 15_000, 30_000]);
const DIGEST_PATTERN = /^sha256:[a-f0-9]{64}$/;

function parseImageRef(imageRef) {
  if (
    typeof imageRef !== 'string' ||
    !imageRef ||
    /\s/.test(imageRef) ||
    imageRef.includes('@') ||
    imageRef.startsWith('-')
  ) {
    throw new Error(`Invalid tagged image reference: ${String(imageRef)}`);
  }
  const lastColon = imageRef.lastIndexOf(':');
  const lastSlash = imageRef.lastIndexOf('/');
  if (lastColon <= lastSlash) {
    throw new Error(`Image reference must include an explicit tag: ${imageRef}`);
  }
  const repository = imageRef.slice(0, lastColon);
  const tag = imageRef.slice(lastColon + 1);
  if (
    !repository ||
    !tag ||
    repository.startsWith('/') ||
    repository.endsWith('/') ||
    repository.slice(lastSlash + 1).includes(':')
  ) {
    throw new Error(`Invalid tagged image reference: ${imageRef}`);
  }
  return { imageRef, repository, tag };
}

function parsePositiveInteger(value, flagName) {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw new Error(`Invalid ${flagName} value: ${String(value)}`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(`Invalid ${flagName} value: ${value}`);
  }
  return parsed;
}

function parseBackoffMs(value) {
  if (typeof value !== 'string' || !value) {
    throw new Error(`Invalid --backoff-ms value: ${String(value)}`);
  }
  return value.split(',').map((part) => {
    if (!/^\d+$/.test(part)) {
      throw new Error(`Invalid --backoff-ms value: ${value}`);
    }
    const ms = Number(part);
    if (!Number.isSafeInteger(ms) || ms < 0) {
      throw new Error(`Invalid --backoff-ms value: ${value}`);
    }
    return ms;
  });
}

function parseArgs(argv) {
  let imageRef;
  let maxAttempts = DEFAULT_MAX_ATTEMPTS;
  let backoffMs = [...DEFAULT_BACKOFF_MS];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--max-attempts') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --max-attempts');
      maxAttempts = parsePositiveInteger(argv[++i], '--max-attempts');
    } else if (arg === '--backoff-ms') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --backoff-ms');
      backoffMs = parseBackoffMs(argv[++i]);
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (imageRef === undefined) {
      imageRef = arg;
    } else {
      throw new Error(`Unexpected extra argument: ${arg}`);
    }
  }

  if (imageRef === undefined) {
    throw new Error('Expected a tagged image reference argument');
  }
  const parsedRef = parseImageRef(imageRef);
  return { ...parsedRef, maxAttempts, backoffMs };
}

function extractRepoDigest(rawOutput, repository) {
  let parsed;
  try {
    parsed = JSON.parse(String(rawOutput).trim());
  } catch {
    throw new Error(`Failed to parse docker inspect RepoDigests JSON for ${repository}`);
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error(`No repo digest found for ${repository}`);
  }

  const prefix = `${repository}@`;
  const digests = new Set();
  for (const entry of parsed) {
    if (typeof entry !== 'string' || !entry.startsWith(prefix)) continue;
    const digest = entry.slice(prefix.length);
    if (!DIGEST_PATTERN.test(digest)) {
      throw new Error(`Invalid repo digest for ${repository}: ${digest}`);
    }
    digests.add(digest);
  }

  if (digests.size === 0) {
    throw new Error(`No repo digest found for ${repository}`);
  }
  if (digests.size > 1) {
    throw new Error(`Ambiguous repo digests for ${repository}: ${[...digests].join(', ')}`);
  }
  return [...digests][0];
}

function runDocker(args, { captureStdout = false, stderr = process.stderr } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', args, {
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let stdout = '';
    if (captureStdout) {
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (chunk) => {
        stdout += chunk;
      });
    } else {
      child.stdout.on('data', (chunk) => {
        stderr.write(chunk);
      });
    }
    child.stderr.on('data', (chunk) => {
      stderr.write(chunk);
    });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      resolve({ code, signal, stdout });
    });
  });
}

function formatFailure(result) {
  if (result.signal) return `signal ${result.signal}`;
  return `exit code ${result.code}`;
}

async function pushDockerImage({
  imageRef,
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
  backoffMs = DEFAULT_BACKOFF_MS,
  runDocker: execDocker = runDocker,
  sleep = setTimeout,
  stderr = process.stderr,
  log = (line) => stderr.write(`${line}\n`)
}) {
  const { repository } = parseImageRef(imageRef);
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1) {
    throw new Error(`Invalid maxAttempts: ${String(maxAttempts)}`);
  }
  if (
    !Array.isArray(backoffMs) ||
    !backoffMs.every((ms) => Number.isSafeInteger(ms) && ms >= 0)
  ) {
    throw new Error(`Invalid backoffMs: ${String(backoffMs)}`);
  }

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const pushResult = await execDocker(['push', imageRef], { captureStdout: false, stderr });
    if (pushResult.code === 0 && !pushResult.signal) break;
    const reason = formatFailure(pushResult);
    if (attempt === maxAttempts) {
      throw new Error(`docker push ${imageRef} failed after ${maxAttempts} attempts (${reason})`);
    }
    const delayMs = backoffMs.length
      ? backoffMs[Math.min(attempt - 1, backoffMs.length - 1)]
      : 0;
    log(
      `[push-docker-image] push attempt ${attempt}/${maxAttempts} failed (${reason}); retrying in ${delayMs}ms`
    );
    await sleep(delayMs);
  }

  const inspectResult = await execDocker(
    ['inspect', '--format', '{{json .RepoDigests}}', imageRef],
    { captureStdout: true, stderr }
  );
  if (inspectResult.code !== 0 || inspectResult.signal) {
    throw new Error(`docker inspect ${imageRef} failed (${formatFailure(inspectResult)})`);
  }
  return extractRepoDigest(inspectResult.stdout, repository);
}

async function main(argv = process.argv.slice(2), deps = {}) {
  const { imageRef, maxAttempts, backoffMs } = parseArgs(argv);
  const digest = await pushDockerImage({ imageRef, maxAttempts, backoffMs, ...deps });
  const stdout = deps.stdout || process.stdout;
  stdout.write(`${digest}\n`);
  return digest;
}

if (require.main === module) {
  main().catch((error) => {
    process.stderr.write(`[push-docker-image] ${error.message}\n`);
    process.exitCode = 1;
  });
}

module.exports = {
  DEFAULT_BACKOFF_MS,
  DEFAULT_MAX_ATTEMPTS,
  DIGEST_PATTERN,
  extractRepoDigest,
  main,
  parseArgs,
  parseImageRef,
  pushDockerImage,
  runDocker
};
