#!/usr/bin/env node
/**
 * Generate a deterministic static manifest of real git last-commit timestamps
 * for every Technical Center Markdown article in src/components/tech-center/entries.json.
 *
 * Uses a single `git log` pass instead of per-file git invocations. On shallow
 * clones (e.g. CI fetch-depth: 1), existing manifest entries are preserved so
 * historical modification timestamps are not collapsed to the latest commit.
 */

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const ENTRIES_PATH = path.join(ROOT, 'src/components/tech-center/entries.json');
const OUTPUT_PATH = path.join(ROOT, 'src/content/tech-center/generated-lastmod.json');
const CONTENT_PREFIX = 'src/content/tech-center';

function toUtcIsoSeconds(raw) {
  const parsed = new Date(raw);
  if (!Number.isFinite(parsed.getTime())) return null;
  return parsed.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function isShallowRepo(rootDir) {
  try {
    const out = execFileSync('git', ['rev-parse', '--is-shallow-repository'], {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
    return out === 'true';
  } catch {
    return true;
  }
}

function readGitFileTimestamps(rootDir) {
  const fileTimestamps = new Map();
  let stdout = '';
  try {
    stdout = execFileSync(
      'git',
      ['log', '--format=__COMMIT__%cI', '--name-only', '--', CONTENT_PREFIX],
      {
        cwd: rootDir,
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'pipe']
      }
    );
  } catch {
    return fileTimestamps;
  }

  let currentIso = null;
  for (const rawLine of stdout.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('__COMMIT__')) {
      currentIso = toUtcIsoSeconds(line.slice('__COMMIT__'.length));
      continue;
    }
    if (!currentIso) continue;
    const normalized = line.replaceAll('\\', '/');
    if (!fileTimestamps.has(normalized)) {
      fileTimestamps.set(normalized, currentIso);
    }
  }
  return fileTimestamps;
}

function resolveRelativeArticlePath(rootDir, slug) {
  const match = slug.match(/^\/([^/]+)\/([^/]+)\/([^/]+)$/);
  if (!match) return null;
  const [, locale, section, articleSlug] = match;
  const localized = `${CONTENT_PREFIX}/${locale}/${section}/${articleSlug}.md`;
  if (fs.existsSync(path.join(rootDir, localized))) return localized;
  if (locale === 'zh') {
    const legacy = `${CONTENT_PREFIX}/${section}/${articleSlug}.md`;
    if (fs.existsSync(path.join(rootDir, legacy))) return legacy;
  }
  return localized;
}

function generateTechCenterLastmod(rootDir = ROOT, { check = false } = {}) {
  const entries = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/components/tech-center/entries.json'), 'utf8'));
  const outputPath = path.join(rootDir, 'src/content/tech-center/generated-lastmod.json');
  const existing = fs.existsSync(outputPath)
    ? JSON.parse(fs.readFileSync(outputPath, 'utf8'))
    : {};
  const shallow = isShallowRepo(rootDir);

  if (shallow && Object.keys(existing).length > 0 && !check) {
    console.log(
      `[generate-tech-center-lastmod] shallow clone detected; keeping ${Object.keys(existing).length} committed timestamps`
    );
    return { count: Object.keys(existing).length, shallow: true, updated: false };
  }

  const gitTimestamps = readGitFileTimestamps(rootDir);
  const manifest = {};
  let missing = 0;

  for (const entry of entries) {
    const relPath = resolveRelativeArticlePath(rootDir, entry.slug);
    const gitIso = relPath ? gitTimestamps.get(relPath) : null;
    const resolved = gitIso || (typeof existing[entry.slug] === 'string' ? existing[entry.slug] : null);
    if (resolved) {
      manifest[entry.slug] = resolved;
    } else {
      missing += 1;
    }
  }

  const sortedManifest = Object.fromEntries(
    Object.entries(manifest).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  );
  const serialized = `${JSON.stringify(sortedManifest, null, 2)}\n`;
  const previous = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, 'utf8') : '';

  if (check) {
    if (previous !== serialized) {
      throw new Error(
        'src/content/tech-center/generated-lastmod.json is out of date; run `node scripts/generate-tech-center-lastmod.js`'
      );
    }
    return { count: Object.keys(sortedManifest).length, missing, shallow, updated: false };
  }

  const updated = previous !== serialized;
  if (updated) {
    fs.writeFileSync(outputPath, serialized, 'utf8');
  }
  console.log(
    `[generate-tech-center-lastmod] entries=${entries.length}; resolved=${Object.keys(sortedManifest).length}; missing=${missing}; updated=${updated}`
  );
  return { count: Object.keys(sortedManifest).length, missing, shallow, updated };
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  generateTechCenterLastmod(ROOT, { check });
}

module.exports = { generateTechCenterLastmod, resolveRelativeArticlePath, toUtcIsoSeconds };
