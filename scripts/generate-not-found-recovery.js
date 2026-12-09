#!/usr/bin/env node
/**
 * Generate a compact static manifest of published guide/reference recovery paths
 * for the lazy-loaded client 404 recovery component:
 *   - src/components/home/generated-not-found-recovery.json
 *
 * Keeping this manifest out of NotFoundPage's server-to-client props avoids
 * serializing ~100 KB of 404 recovery URLs into the RSC Flight payload of every
 * statically exported HTML page, while keeping the 404 chunk small (~5 KiB gzip)
 * instead of bundling the 4 MB tech-center entries catalog.
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const TECH_LOCALES = ['zh', 'en'];
const OUTPUT_REL_PATH = 'src/components/home/generated-not-found-recovery.json';

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function buildNotFoundRecoveryManifest(rootDir = ROOT) {
  const guideRegistry = readJson(path.join(rootDir, 'src/content/guides/registry.json'));
  const techEntries = readJson(path.join(rootDir, 'src/components/tech-center/entries.json'));

  const guideSlugs = guideRegistry.entries.map((entry) => entry.slug);
  const publishedTechLocales = TECH_LOCALES.filter((locale) =>
    techEntries.some((entry) => entry.slug.startsWith(`/${locale}/`))
  );

  const localesByPath = new Map();
  for (const locale of TECH_LOCALES) {
    const paths = [
      ...guideSlugs.map((slug) => `/guide/${slug}`),
      ...techEntries
        .filter(
          (entry) =>
            entry.slug.startsWith(`/${locale}/guide/`) ||
            entry.slug.startsWith(`/${locale}/reference/`)
        )
        .map((entry) => entry.slug.replace(/^\/(zh|en)/, ''))
    ];

    for (const articlePath of paths) {
      let locales = localesByPath.get(articlePath);
      if (!locales) {
        locales = new Set();
        localesByPath.set(articlePath, locales);
      }
      locales.add(locale);
    }
  }

  const both = [];
  const zh = [];
  const en = [];

  for (const [articlePath, locales] of [...localesByPath.entries()].sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0
  )) {
    const hasZh = locales.has('zh');
    const hasEn = locales.has('en');
    if (hasZh && hasEn) both.push(articlePath);
    else if (hasZh) zh.push(articlePath);
    else if (hasEn) en.push(articlePath);
  }

  return {
    publishedTechLocales,
    articles: { both, zh, en }
  };
}

function serializeManifest(manifest) {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

function generateNotFoundRecovery(rootDir = ROOT, { check = false } = {}) {
  const outputPath = path.join(rootDir, OUTPUT_REL_PATH);
  const manifest = buildNotFoundRecoveryManifest(rootDir);
  const serialized = serializeManifest(manifest);
  const previous = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, 'utf8') : null;

  if (check) {
    if (previous !== serialized) {
      throw new Error(
        `${OUTPUT_REL_PATH} is out of date; run \`node scripts/generate-not-found-recovery.js\``
      );
    }
    return { manifest, updated: false };
  }

  const updated = previous !== serialized;
  if (updated) {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, serialized, 'utf8');
  }

  const totalArticles =
    manifest.articles.both.length + manifest.articles.zh.length + manifest.articles.en.length;
  console.log(
    `[generate-not-found-recovery] articles=${totalArticles} ` +
      `(both=${manifest.articles.both.length}, zh=${manifest.articles.zh.length}, en=${manifest.articles.en.length}, ` +
      `bytes=${Buffer.byteLength(serialized, 'utf8')}, updated=${updated})`
  );
  return { manifest, updated };
}

if (require.main === module) {
  const check = process.argv.includes('--check');
  generateNotFoundRecovery(ROOT, { check });
}

module.exports = {
  OUTPUT_REL_PATH,
  buildNotFoundRecoveryManifest,
  generateNotFoundRecovery,
  serializeManifest
};
