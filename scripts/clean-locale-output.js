#!/usr/bin/env node
/** Finalize static output for the selected site variant. */
const fs = require('node:fs');
const path = require('node:path');
const {
  buildLegacyFaqMaps,
  buildRedirects,
  getTechIdentities,
  getTechRoutesToRemove,
  writeCloudflareWorker,
  writeNginxRedirectMap
} = require('./lib/redirects');
const {
  getUrlAliasAuthorityDigest,
  getUrlAliasAuthoritySummary,
  readUrlAliasAuthority
} = require('./lib/url-alias-authority');
const {
  INDEXNOW_KEYS,
  getPublishedLocaleCodes,
  localeCodes,
  resolveSiteVariant
} = require('./lib/site-variant');

const rootDir = path.join(__dirname, '..');
const outDir = path.join(rootDir, 'out');
const nextDir = path.join(rootDir, '.next');
const variant = resolveSiteVariant();
const allowedLocales = new Set(getPublishedLocaleCodes(variant));
const techIdentities = getTechIdentities(rootDir);
const aliasAuthority = readUrlAliasAuthority(rootDir);
const aliasAuthoritySummary = getUrlAliasAuthoritySummary(aliasAuthority);
const aliasAuthorityMetadata = {
  authorityDigest: getUrlAliasAuthorityDigest(aliasAuthority),
  authoritySourceCount: aliasAuthority.records.length,
  authorityTargetCount: aliasAuthoritySummary.targets,
  authoritySourceHosts: aliasAuthoritySummary.sourceHosts,
  authorityManyToOneTargets: aliasAuthoritySummary.manyToOneTargets
};

function removePath(targetPath) {
  if (!fs.existsSync(targetPath)) return 0;
  fs.rmSync(targetPath, { recursive: true, force: true });
  return 1;
}

function removeRouteDocuments(route) {
  const relativeRoute = route.replace(/^\/+|\/+$/g, '');
  if (!relativeRoute) return 0;
  return [
    path.join(outDir, `${relativeRoute}.html`),
    path.join(outDir, `${relativeRoute}.txt`)
  ].reduce((count, targetPath) => count + removePath(targetPath), 0);
}

function removeRoute(route) {
  const relativeRoute = route.replace(/^\/+|\/+$/g, '');
  if (!relativeRoute) return 0;
  return removeRouteDocuments(route) + removePath(path.join(outDir, relativeRoute));
}

function walkHtmlFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return walkHtmlFiles(entryPath);
    return entry.isFile() && entry.name.endsWith('.html') ? [entryPath] : [];
  });
}

function replaceRobotsMeta(html, robotsTag) {
  const robotsPattern = /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/gi;
  let seen = false;
  if (robotsPattern.test(html)) {
    return html.replace(robotsPattern, () => {
      if (seen) return '';
      seen = true;
      return robotsTag;
    });
  }
  return html.replace(/<\/head>/i, `${robotsTag}</head>`);
}

function normalizeNotFoundRobots() {
  const robotsTag = '<meta name="robots" content="noindex, follow"/>';
  for (const fileName of ['404.html', '_not-found.html']) {
    const filePath = path.join(outDir, fileName);
    if (!fs.existsSync(filePath)) continue;
    const html = fs.readFileSync(filePath, 'utf8');
    const nextHtml = replaceRobotsMeta(html, robotsTag);
    if (nextHtml !== html) {
      fs.writeFileSync(filePath, nextHtml);
    }
  }
}

function patchPreviewRobots() {
  let patched = 0;
  const robotsTag = '<meta name="robots" content="noindex, nofollow"/>';
  for (const filePath of walkHtmlFiles(outDir)) {
    const html = fs.readFileSync(filePath, 'utf8');
    const nextHtml = replaceRobotsMeta(html, robotsTag);
    if (nextHtml !== html) {
      fs.writeFileSync(filePath, nextHtml);
      patched += 1;
    }
  }
  return patched;
}

let removed = 0;
for (const locale of localeCodes) {
  if (allowedLocales.has(locale)) continue;
  removed += removePath(path.join(outDir, locale));
  removed += removePath(path.join(outDir, `${locale}.html`));
  removed += removePath(path.join(outDir, `${locale}.txt`));
}

for (const route of getTechRoutesToRemove(techIdentities, variant)) {
  removed += route === '/tech-center' ? removeRouteDocuments(route) : removeRoute(route);
}

if (variant === 'preview') {
  removed += removeRoute('/guide');
  removed += removeRoute('/industry');
} else {
  removed += removeRoute('/zh/guide');
  removed += removeRoute('/en/guide');
  const ownerLocale = variant === 'cn' ? 'zh' : 'en';
  removed += removeRoute(`/${ownerLocale}/industry`);
}

// CN-only pages (ads, /troubleshoot hub, /wiki) are exported by Next static export;
// the international io artifact must ship none of them.
if (variant === 'io') {
  removed += removeRoute('/ads');
  removed += removeRouteDocuments('/troubleshoot');
  removed += removeRoute('/wiki');
}

const { cnRedirects, ioRedirects } = buildRedirects(rootDir);
const legacyFaqMaps = buildLegacyFaqMaps(rootDir);
writeNginxRedirectMap(
  nextDir,
  variant === 'cn' ? cnRedirects : new Map(),
  aliasAuthorityMetadata,
  variant === 'cn' ? legacyFaqMaps : null,
  variant === 'io' ? 'io' : 'cn'
);
removePath(path.join(outDir, '_redirects'));
if (variant === 'cn') {
  removed += removePath(path.join(outDir, 'faq-index.en.json'));
} else if (variant === 'io') {
  removed += removePath(path.join(outDir, 'faq-index.zh.json'));
}
normalizeNotFoundRobots();

let previewHtmlPatched = 0;
if (variant === 'preview') {
  previewHtmlPatched = patchPreviewRobots();
  writeCloudflareWorker(outDir, new Map(), true, aliasAuthorityMetadata);
  fs.writeFileSync(path.join(outDir, '.assetsignore'), '_worker.js\n');
} else if (variant === 'io') {
  writeCloudflareWorker(outDir, ioRedirects, false, aliasAuthorityMetadata, legacyFaqMaps, 'io');
  fs.writeFileSync(path.join(outDir, '.assetsignore'), '_worker.js\n');
}

for (const key of Object.values(INDEXNOW_KEYS)) {
  removePath(path.join(outDir, `${key}.txt`));
}
const activeIndexNowKey = Object.hasOwn(INDEXNOW_KEYS, variant) ? INDEXNOW_KEYS[variant] : null;
if (activeIndexNowKey) {
  fs.writeFileSync(path.join(outDir, `${activeIndexNowKey}.txt`), activeIndexNowKey, 'utf8');
}

console.log(
  `[clean-locale-output] variant=${variant}; kept=${[...allowedLocales].join(
    ','
  )}; removed=${removed}; previewHtmlPatched=${previewHtmlPatched}; indexnow=${activeIndexNowKey ? `${activeIndexNowKey}.txt` : 'disabled'}`
);
