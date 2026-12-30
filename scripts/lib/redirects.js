const fs = require('node:fs');
const path = require('node:path');
const {
  getDefaultLocale,
  getProductionBaseUrls,
  getPublishedLocaleCodes
} = require('./site-variant');

const EN_ROUTE_REGISTRY = path.join('src', 'faq', 'generated-en-route-registry.json');
const IO_PREFIXED_LOCALES = getPublishedLocaleCodes('io').filter(
  (locale) => locale !== getDefaultLocale('io')
);
const PREVIEW_FALLBACK_LOCALES = getPublishedLocaleCodes('preview');

function readObjectLiteral(rootDir, relativePath, variableName) {
  const filePath = path.join(rootDir, relativePath);
  const source = fs.readFileSync(filePath, 'utf8');
  const ts = require('typescript');
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true);

  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== variableName) continue;
      let initializer = declaration.initializer;
      while (
        initializer &&
        (ts.isAsExpression(initializer) ||
          ts.isSatisfiesExpression(initializer) ||
          ts.isParenthesizedExpression(initializer))
      ) {
        initializer = initializer.expression;
      }
      if (!initializer || !ts.isObjectLiteralExpression(initializer)) {
        throw new Error(`${variableName} in ${relativePath} must be an object literal`);
      }

      return { ts, initializer };
    }
  }

  throw new Error(`Missing ${variableName} in ${relativePath}`);
}

function getPropertyNameText(ts, name, relativePath) {
  if (ts.isStringLiteral(name) || ts.isNumericLiteral(name) || ts.isIdentifier(name)) {
    return name.text;
  }
  throw new Error(`Unsupported property name in ${relativePath}`);
}

function readObjectKeys(rootDir, relativePath, variableName) {
  const { ts, initializer } = readObjectLiteral(rootDir, relativePath, variableName);
  return initializer.properties.map((property) => {
    if (!ts.isPropertyAssignment(property)) {
      throw new Error(`Unsupported property in ${variableName} from ${relativePath}`);
    }
    return getPropertyNameText(ts, property.name, relativePath);
  });
}

function readLegacyFaqQuestions(rootDir) {
  const relativePath = 'src/faq/en.ts';
  const { ts, initializer } = readObjectLiteral(rootDir, relativePath, 'faq');
  return initializer.properties.map((property) => {
    if (!ts.isPropertyAssignment(property) || !ts.isObjectLiteralExpression(property.initializer)) {
      throw new Error(`Unsupported FAQ entry in ${relativePath}`);
    }
    const slug = getPropertyNameText(ts, property.name, relativePath);
    let question = null;
    for (const field of property.initializer.properties) {
      if (!ts.isPropertyAssignment(field)) continue;
      if (getPropertyNameText(ts, field.name, relativePath) !== 'Question') continue;
      if (
        ts.isStringLiteral(field.initializer) ||
        ts.isNoSubstitutionTemplateLiteral(field.initializer)
      ) {
        question = field.initializer.text;
        break;
      }
    }
    if (typeof question !== 'string' || !question.trim()) {
      throw new Error(`Missing Question for FAQ entry ${slug} in ${relativePath}`);
    }
    return { slug, question };
  });
}

function normalizeFaqSlugStem(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function deriveLegacyFiveWordFaqAliases(entries) {
  const counts = new Map();
  const candidates = [];

  for (const { slug, question } of entries) {
    if (typeof slug !== 'string' || !slug || typeof question !== 'string') continue;
    const words = question.trim().replace(/\?+$/, '').split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    const fiveWordKey = words.slice(0, 5).join('-').toLowerCase();
    if (
      fiveWordKey.includes('/') ||
      fiveWordKey.includes('?') ||
      fiveWordKey.startsWith('~')
    ) {
      continue;
    }
    counts.set(fiveWordKey, (counts.get(fiveWordKey) || 0) + 1);
    candidates.push({ fiveWordKey, slug });
  }

  const aliases = new Map();
  for (const { fiveWordKey, slug } of candidates) {
    if (counts.get(fiveWordKey) !== 1) continue;
    const normalizedPrefix = normalizeFaqSlugStem(fiveWordKey);
    const normalizedSlug = slug.toLowerCase();
    if (
      !normalizedPrefix ||
      (normalizedSlug !== normalizedPrefix && !normalizedSlug.startsWith(`${normalizedPrefix}-`))
    ) {
      continue;
    }
    aliases.set(fiveWordKey, slug);
  }
  return aliases;
}

function getPublishedFaqIds(rootDir) {
  const registry = readRouteRegistry(rootDir);
  const english = registry.records.map((record) => record.canonicalSlug);
  const chinese = [
    ...new Set([
      ...readObjectKeys(rootDir, 'src/faq/zh.ts', 'faqZhLegacy'),
      ...readObjectKeys(rootDir, 'src/faq/w2.ts', 'faqW2Zh'),
      ...readObjectKeys(rootDir, 'src/faq/w3.ts', 'faqW3Zh')
    ])
  ];

  if (!english.length || !chinese.length) throw new Error('Published FAQ IDs must not be empty');
  if (new Set(english).size !== english.length) {
    throw new Error('Published English FAQ canonical slugs must be unique');
  }
  return { chinese, english };
}

function readRouteRegistry(rootDir) {
  const registryPath = path.join(rootDir, EN_ROUTE_REGISTRY);
  const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
  if (!Array.isArray(registry.records) || !registry.records.length) {
    throw new Error('English FAQ route registry must contain records');
  }
  if (!Array.isArray(registry.collisionLedger)) {
    throw new Error('English FAQ route registry must contain a collision ledger');
  }
  return registry;
}

function getFaqRedirectProjection(rootDir) {
  const registry = readRouteRegistry(rootDir);
  const byCanonicalSlug = new Map();
  const byLegacySource = new Map();

  for (const record of registry.records) {
    if (!record.contentId || !record.canonicalSlug) {
      throw new Error('English FAQ route registry contains an incomplete record');
    }
    if (byCanonicalSlug.has(record.canonicalSlug)) {
      throw new Error(`Duplicate canonical FAQ slug: ${record.canonicalSlug}`);
    }
    byCanonicalSlug.set(record.canonicalSlug, record);
    if (!Array.isArray(record.legacySources) || !record.legacySources.length) {
      throw new Error(`FAQ registry record has no legacy source: ${record.contentId}`);
    }
    for (const sourceSlug of record.legacySources) {
      if (typeof sourceSlug !== 'string' || !sourceSlug) {
        throw new Error(`FAQ registry has an invalid legacy source: ${record.contentId}`);
      }
      const candidates = byLegacySource.get(sourceSlug) || [];
      candidates.push(record);
      byLegacySource.set(sourceSlug, candidates);
    }
  }

  const deniedSources = new Set(
    registry.records
      .filter((record) => record.collisionDisposition === 'no-redirect')
      .flatMap((record) => record.legacySources)
  );
  for (const ledgerEntry of registry.collisionLedger) {
    if (ledgerEntry.disposition !== 'no-redirect' || !ledgerEntry.sourceSlug) {
      throw new Error(`Collision ledger contains an invalid entry: ${ledgerEntry.sourceSlug || '<missing>'}`);
    }
    deniedSources.add(ledgerEntry.sourceSlug);
  }

  const eligible = [];
  for (const record of registry.records) {
    if (record.routeStatus !== 'repaired' || record.collisionDisposition !== 'none') continue;
    for (const sourceSlug of record.legacySources) {
      const candidates = byLegacySource.get(sourceSlug) || [];
      if (candidates.length !== 1 || candidates[0].contentId !== record.contentId) {
        throw new Error(
          `Ambiguous FAQ redirect source ${sourceSlug} (${candidates.map((candidate) => candidate.contentId).join(', ')})`
        );
      }
      if (deniedSources.has(sourceSlug)) {
        throw new Error(`Eligible FAQ redirect source is explicitly denied: ${sourceSlug}`);
      }
      if (!byCanonicalSlug.has(record.canonicalSlug)) {
        throw new Error(`Missing FAQ redirect target: ${record.canonicalSlug}`);
      }
      const targetOwner = byLegacySource.get(record.canonicalSlug);
      if (targetOwner && targetOwner[0].contentId !== record.contentId) {
        throw new Error(`FAQ redirect target points to a legacy alias: ${record.canonicalSlug}`);
      }
      eligible.push({
        contentId: record.contentId,
        sourceSlug,
        canonicalSlug: record.canonicalSlug
      });
    }
  }

  const eligibleTargets = new Map();
  for (const entry of eligible) {
    const targets = eligibleTargets.get(entry.canonicalSlug) || [];
    targets.push(entry);
    eligibleTargets.set(entry.canonicalSlug, targets);
  }
  for (const [canonicalSlug, entries] of eligibleTargets) {
    if (entries.length > 1) {
      throw new Error(
        `Many-to-one FAQ redirect candidates for ${canonicalSlug}: ${entries
          .map((entry) => entry.sourceSlug)
          .join(', ')}`
      );
    }
  }

  return {
    registry,
    byCanonicalSlug,
    byLegacySource,
    deniedSources,
    eligible
  };
}

function getTechPaths(rootDir) {
  return getTechIdentities(rootDir).map((identity) => identity.sourcePath);
}

// The deep-content column moved from /tutorial/ to /guide/ in 2026-09, so the retired China
// Site addresses stay in the redirect map. The IO Site never served these routes.
const RETIRED_DEEP_CONTENT_SLUGS = [
  'ai-support-build-or-buy',
  'open-source-vs-commercial',
  'private-deployment-topology',
  'self-hostable-platform-selection'
];

function getRetiredDeepContentRedirects() {
  return RETIRED_DEEP_CONTENT_SLUGS.flatMap((slug) =>
    ['/tutorial/', '/zh/tutorial/'].map((prefix) => [
      `${prefix}${slug}`,
      `/guide/${slug}`
    ])
  );
}

function getTechIdentities(rootDir) {
  const entries = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src', 'components', 'tech-center', 'entries.json'), 'utf8')
  );
  const identities = entries.map((entry) => {
    const match = entry.slug.match(/^\/([^/]+)(\/[^?#]+)$/);
    if (!match) throw new Error(`Invalid technical page identity: ${entry.slug}`);
    const [, locale, canonicalPath] = match;
    if (locale !== locale.toLowerCase() || canonicalPath !== canonicalPath.toLowerCase()) {
      throw new Error(`Technical page identity must use lowercase fields: ${entry.slug}`);
    }
    return {
      key: `${locale}|${canonicalPath}`,
      locale,
      canonicalPath,
      sourcePath: `/${locale}${canonicalPath}`
    };
  });
  if (new Set(identities.map((identity) => identity.key)).size !== identities.length) {
    throw new Error('Technical Page Identities must be unique');
  }
  return identities;
}

function getTechRoutesToRemove(identities, variant) {
  const routes = new Set();
  const canonicalOwners = new Map();

  for (const identity of identities) {
    const owners = canonicalOwners.get(identity.canonicalPath) || new Set();
    if (identity.locale === 'zh') owners.add('cn');
    if (identity.locale === 'en') owners.add('io');
    canonicalOwners.set(identity.canonicalPath, owners);

    if (variant === 'preview') routes.add(identity.canonicalPath);
    else routes.add(identity.sourcePath);
  }

  if (variant === 'preview') {
    routes.add('/tech-center');
    routes.add('/tech-center/page');
    return routes;
  }

  routes.add('/zh/tech-center');
  routes.add('/en/tech-center');
  if (![...canonicalOwners.values()].some((owners) => owners.has(variant))) {
    routes.add('/tech-center');
  }
  for (const [canonicalPath, owners] of canonicalOwners) {
    if (!owners.has(variant)) routes.add(canonicalPath);
  }
  return routes;
}

function addRedirect(redirects, source, target) {
  const setRedirect = (sourcePath) => {
    const currentTarget = redirects.get(sourcePath);
    if (currentTarget && currentTarget !== target) {
      throw new Error(`Conflicting redirect source ${sourcePath}: ${currentTarget} vs ${target}`);
    }
    redirects.set(sourcePath, target);
  };
  setRedirect(source);
  if (source !== '/' && !source.endsWith('/') && !source.endsWith('/:path*'))
    setRedirect(`${source}/`);
}

function compareRedirectEntries([left], [right]) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function readPublishedBlogPaths(rootDir, locale) {
  const blogDir = path.join(rootDir, 'content', 'blogs', locale);
  if (!fs.existsSync(blogDir)) return [];
  const paths = [];
  for (const file of fs.readdirSync(blogDir)) {
    if (!file.endsWith('.mdx') && !file.endsWith('.md')) continue;
    const source = fs.readFileSync(path.join(blogDir, file), 'utf8');
    const fmMatch = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (fmMatch && /^\s*draft:\s*true\s*$/m.test(fmMatch[1])) continue;
    const slug = file.replace(/\.(?:mdx|md)$/, '');
    paths.push(`/blog/${slug}`);
  }
  return paths;
}

function readPublishedCustomerPaths(rootDir) {
  const paths = [];
  const categoriesPath = path.join(rootDir, 'content', 'customers', 'categories.json');
  if (fs.existsSync(categoriesPath)) {
    const categories = JSON.parse(fs.readFileSync(categoriesPath, 'utf8'));
    for (const category of categories) {
      if (category?.slug) paths.push(`/customers/categories/${category.slug}`);
    }
  }
  const solutionsRoot = path.join(rootDir, 'content', 'customers', 'solutions');
  if (fs.existsSync(solutionsRoot)) {
    for (const categoryEntry of fs.readdirSync(solutionsRoot, { withFileTypes: true })) {
      if (!categoryEntry.isDirectory()) continue;
      const categoryDir = path.join(solutionsRoot, categoryEntry.name);
      for (const file of fs.readdirSync(categoryDir)) {
        if (!file.endsWith('.json')) continue;
        const slug = file.slice(0, -'.json'.length);
        paths.push(`/customers/${categoryEntry.name}/${slug}`);
      }
    }
  }
  return paths;
}

function buildPublishedCrossHostPaths(rootDir) {
  const categoryManifest = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src', 'faq', 'category-slugs.json'), 'utf8')
  );
  const guides = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src', 'content', 'guides', 'registry.json'), 'utf8')
  ).entries || [];
  const techIdentities = getTechIdentities(rootDir);
  const compareSlugs = [
    'dify-vs-fastgpt',
    'maxkb-vs-fastgpt',
    'ragflow-vs-fastgpt',
    'self-build-vs-platform'
  ];

  const cnPublishedPaths = new Set([
    '/',
    '/price',
    '/contact',
    '/contact/embed',
    '/blog',
    '/faq',
    '/compare',
    '/guide',
    '/industry',
    '/tech-center',
    '/troubleshoot',
    '/videos',
    '/wiki',
    '/customers'
  ]);
  const ioPublishedPaths = new Set([
    '/',
    '/price',
    '/contact',
    '/contact/embed',
    '/blog',
    '/faq',
    '/compare',
    '/guide',
    '/industry',
    '/tech-center'
  ]);

  for (const slug of Object.keys(categoryManifest.bilingual || {})) {
    cnPublishedPaths.add(`/faq/category/${slug}`);
    ioPublishedPaths.add(`/faq/category/${slug}`);
  }
  for (const slug of Object.keys(categoryManifest.zhOnly || {})) {
    cnPublishedPaths.add(`/faq/category/${slug}`);
  }
  for (const slug of compareSlugs) {
    cnPublishedPaths.add(`/compare/${slug}`);
    ioPublishedPaths.add(`/compare/${slug}`);
  }
  for (const guide of guides) {
    if (!guide?.slug) continue;
    cnPublishedPaths.add(`/guide/${guide.slug}`);
    ioPublishedPaths.add(`/guide/${guide.slug}`);
  }
  for (const blogPath of readPublishedBlogPaths(rootDir, 'zh')) cnPublishedPaths.add(blogPath);
  for (const blogPath of readPublishedBlogPaths(rootDir, 'en')) ioPublishedPaths.add(blogPath);
  for (const customerPath of readPublishedCustomerPaths(rootDir)) cnPublishedPaths.add(customerPath);

  let zhTechCount = 0;
  let enTechCount = 0;
  for (const identity of techIdentities) {
    if (identity.locale === 'zh') {
      cnPublishedPaths.add(identity.canonicalPath);
      zhTechCount += 1;
    } else if (identity.locale === 'en') {
      ioPublishedPaths.add(identity.canonicalPath);
      enTechCount += 1;
    }
  }
  const TECH_PAGE_SIZE = 24;
  for (let page = 2; page <= Math.ceil(zhTechCount / TECH_PAGE_SIZE); page += 1) {
    cnPublishedPaths.add(`/tech-center/page/${page}`);
  }
  for (let page = 2; page <= Math.ceil(enTechCount / TECH_PAGE_SIZE); page += 1) {
    ioPublishedPaths.add(`/tech-center/page/${page}`);
  }

  return { cnPublishedPaths, ioPublishedPaths };
}

function buildLegacyFaqMaps(rootDir, env = process.env) {
  const { readUrlAliasAuthority } = require('./url-alias-authority');
  const { cn: cnUrl, io: ioUrl } = getProductionBaseUrls(env);
  const { chinese, english } = getPublishedFaqIds(rootDir);
  const authority = readUrlAliasAuthority(rootDir);
  const { cnPublishedPaths, ioPublishedPaths } = buildPublishedCrossHostPaths(rootDir);
  const cnPublished = new Set(chinese);
  const enPublished = new Set(english);
  const cnFaqMap = new Map();
  const enFaqMap = new Map();

  for (const slug of chinese) {
    cnFaqMap.set(slug.toLowerCase(), `${cnUrl}/faq/${encodeURIComponent(slug)}`);
  }
  for (const slug of english) {
    enFaqMap.set(slug.toLowerCase(), `${ioUrl}/faq/${encodeURIComponent(slug)}`);
  }

  for (const record of authority.records) {
    const sourceMatch = record.sourcePath.match(/^\/(?:(?:en|zh|zh-cn|ja)\/)?faq\/([^/]+)$/i);
    const targetMatch = record.targetPath.match(/^\/faq\/([^/]+)$/);
    if (!sourceMatch || !targetMatch) continue;
    const sourceKey = sourceMatch[1].toLowerCase();
    const targetSlug = targetMatch[1];

    if (record.targetHost === 'fastgpt.cn') {
      if (!cnFaqMap.has(sourceKey)) {
        cnFaqMap.set(sourceKey, `${cnUrl}${record.targetPath}`);
      }
      if (enPublished.has(targetSlug) && !enFaqMap.has(sourceKey)) {
        enFaqMap.set(sourceKey, `${ioUrl}/faq/${encodeURIComponent(targetSlug)}`);
      }
    } else if (record.targetHost === 'fastgpt.io') {
      if (!enFaqMap.has(sourceKey)) {
        enFaqMap.set(sourceKey, `${ioUrl}${record.targetPath}`);
      }
      if (cnPublished.has(targetSlug) && !cnFaqMap.has(sourceKey)) {
        cnFaqMap.set(sourceKey, `${cnUrl}/faq/${encodeURIComponent(targetSlug)}`);
      }
    }
  }

  const derivedLegacyAliases = deriveLegacyFiveWordFaqAliases(readLegacyFaqQuestions(rootDir));
  for (const [sourceKey, targetSlug] of derivedLegacyAliases) {
    if (cnPublished.has(targetSlug) && !cnFaqMap.has(sourceKey)) {
      cnFaqMap.set(sourceKey, `${cnUrl}/faq/${encodeURIComponent(targetSlug)}`);
    }
    if (enPublished.has(targetSlug) && !enFaqMap.has(sourceKey)) {
      enFaqMap.set(sourceKey, `${ioUrl}/faq/${encodeURIComponent(targetSlug)}`);
    }
  }

  return { cnUrl, ioUrl, cnFaqMap, enFaqMap, cnPublishedPaths, ioPublishedPaths };
}

function buildRedirects(rootDir, env = process.env) {
  const { buildUrlAliasProjection, readUrlAliasAuthority } = require('./url-alias-authority');
  const { cn: cnUrl, io: ioUrl } = getProductionBaseUrls(env);
  const aliasAuthority = readUrlAliasAuthority(rootDir);
  const ioRedirects = new Map();
  const cnRedirects = new Map();

  addRedirect(cnRedirects, '/pricing', `${cnUrl}/price`);
  addRedirect(ioRedirects, '/pricing', `${ioUrl}/price`);
  addRedirect(cnRedirects, '/docs', 'https://doc.fastgpt.cn/docs/introduction');
  addRedirect(ioRedirects, '/docs', 'https://doc.fastgpt.io/docs/introduction');
  addRedirect(cnRedirects, '/docs/:path*', 'https://doc.fastgpt.cn/docs/:path*');
  addRedirect(ioRedirects, '/docs/:path*', 'https://doc.fastgpt.io/docs/:path*');

  // Enforce production locale ownership on legacy prefixed roots and CN-only /wiki (ADR 0002).
  // Simplified Chinese root/subpath aliases (/zh*, /zh-cn*, /zh-hans*, /zh-sg*) are handled by
  // runtime regex rules in the IO Worker and CN Nginx locations without duplicating literal entries.
  addRedirect(ioRedirects, '/wiki', `${cnUrl}/wiki`);
  addRedirect(ioRedirects, '/en', `${ioUrl}/`);
  addRedirect(ioRedirects, '/en/faq', `${ioUrl}/faq`);

  addRedirect(cnRedirects, '/en', `${ioUrl}/`);
  addRedirect(cnRedirects, '/en/faq', `${ioUrl}/faq`);

  for (const [source, targetPath] of getRetiredDeepContentRedirects()) {
    addRedirect(cnRedirects, source, `${cnUrl}${targetPath}`);
  }

  for (const [sourceHost, redirects] of [
    ['fastgpt.cn', cnRedirects],
    ['fastgpt.io', ioRedirects]
  ]) {
    const projection = buildUrlAliasProjection(aliasAuthority, sourceHost, {
      'fastgpt.cn': cnUrl,
      'fastgpt.io': ioUrl
    });
    for (const [source, target] of projection) addRedirect(redirects, source, target);
  }

  // Cross-host /en/<published-io-path> redirects on fastgpt.cn: only redirect routes actually
  // published on fastgpt.io so unpublished /en/* URLs stay real 404s (no 301 -> 404 chains).
  const { ioPublishedPaths } = buildPublishedCrossHostPaths(rootDir);
  for (const publishedPath of [...ioPublishedPaths].sort()) {
    if (publishedPath === '/' || publishedPath === '/faq') continue;
    const source = `/en${publishedPath}`;
    if (!cnRedirects.has(source)) {
      addRedirect(cnRedirects, source, `${ioUrl}${publishedPath}`);
    }
  }

  // Cross-host redirects on fastgpt.cn for published non-English International Site locales
  // (ADR 0002): only redirect routes in each locale's Published Locale Set; others stay 404.
  const zhBlogPaths = readPublishedBlogPaths(rootDir, 'zh');
  const enBlogPaths = readPublishedBlogPaths(rootDir, 'en');
  for (const locale of IO_PREFIXED_LOCALES) {
    const localeBlogPaths = locale === 'zh-hant' ? zhBlogPaths : enBlogPaths;
    const publishedLocalePaths = ['', '/price', '/blog', ...localeBlogPaths];
    if (locale === 'zh-hant') {
      publishedLocalePaths.push('/contact', '/contact/embed');
    }
    for (const suffix of publishedLocalePaths) {
      const source = `/${locale}${suffix}`;
      if (!cnRedirects.has(source)) {
        addRedirect(cnRedirects, source, `${ioUrl}${source}`);
      }
    }
  }

  return { cnRedirects, ioRedirects };
}

function writeCloudflareWorker(
  outDir,
  redirects,
  noindex,
  metadata = {},
  legacyFaqMaps = null,
  variant = 'io'
) {
  const redirectEntries = JSON.stringify([...redirects].sort(compareRedirectEntries));
  const cnOrigin = legacyFaqMaps?.cnUrl || 'https://fastgpt.cn';
  const ioOrigin = legacyFaqMaps?.ioUrl || 'https://fastgpt.io';
  const cnFaqEntries = JSON.stringify(
    legacyFaqMaps?.cnFaqMap ? [...legacyFaqMaps.cnFaqMap].sort(compareRedirectEntries) : []
  );
  const enFaqEntries = JSON.stringify(
    legacyFaqMaps?.enFaqMap ? [...legacyFaqMaps.enFaqMap].sort(compareRedirectEntries) : []
  );
  const cnPublishedEntries = JSON.stringify(
    legacyFaqMaps?.cnPublishedPaths ? [...legacyFaqMaps.cnPublishedPaths].sort() : []
  );
  const defaultFaqTargetsVar = variant === 'cn' ? 'legacyCnFaqTargets' : 'legacyEnFaqTargets';
  const defaultFaqOriginVar = variant === 'cn' ? 'cnOrigin' : 'ioOrigin';
  const legacyRuntimeLogic = noindex
    ? ''
    : `
    const notFound = async () => {
      const notFoundUrl = new URL('/404', url);
      const notFoundAsset = await env.ASSETS.fetch(new Request(notFoundUrl, request));
      return new Response(notFoundAsset.body, {
        status: 404,
        statusText: 'Not Found',
        headers: notFoundAsset.headers
      });
    };

    const decodeLegacyFaqSlug = (rawSlug) => {
      const strippedSlug = rawSlug.replace(/(?:%3f)+$/i, '');
      const hasTrailingQuestionMark = strippedSlug !== rawSlug;
      if (/%2f/i.test(strippedSlug)) {
        return null;
      }
      let decodedSlug = strippedSlug;
      try {
        decodedSlug = decodeURIComponent(strippedSlug);
      } catch {
        // Preserve the stripped raw slug when percent escapes are malformed.
      }
      return {
        decodedSlug,
        slugLower: decodedSlug.toLowerCase(),
        hasTrailingQuestionMark
      };
    };

    const zhRootMatch = url.pathname.match(/^\\/zh(?:-(?:cn|hans|sg))?\\/?$/i);
    if (zhRootMatch) {
      const redirectUrl = new URL('/', cnOrigin);
      redirectUrl.search = url.search;
      return Response.redirect(redirectUrl, 301);
    }

    const zhSubMatch = url.pathname.match(/^\\/zh(?:-(?:cn|hans|sg))?\\/(.+?)\\/?$/i);
    if (zhSubMatch) {
      const rawRest = zhSubMatch[1];
      if (!rawRest.startsWith('/')) {
        const subPath = '/' + rawRest;
        const zhFaqMatch = subPath.match(/^\\/faq\\/([^/]+)$/i);
        if (zhFaqMatch) {
          const decoded = decodeLegacyFaqSlug(zhFaqMatch[1]);
          if (decoded) {
            const targetUrl = legacyCnFaqTargets.get(decoded.slugLower) || \`\${cnOrigin}/faq\`;
            const redirectUrl = new URL(targetUrl);
            redirectUrl.search = url.search;
            return Response.redirect(redirectUrl, 301);
          }
          return notFound();
        }
        if (publishedCnPaths.has(subPath)) {
          const redirectUrl = new URL(subPath, cnOrigin);
          redirectUrl.search = url.search;
          return Response.redirect(redirectUrl, 301);
        }
      }
      // Unpublished /zh* routes return a local 404 rather than chaining 301 -> 404 or serving English copy.
      return notFound();
    }

    const legacyFaqMatch = url.pathname.match(/^\\/(?:(en|ja)\\/)?faq\\/([^/]+?)\\/?$/i);
    if (legacyFaqMatch) {
      const prefixLocale = legacyFaqMatch[1];
      const decoded = decodeLegacyFaqSlug(legacyFaqMatch[2]);
      if (!decoded) {
        return notFound();
      }
      const { decodedSlug, slugLower, hasTrailingQuestionMark } = decoded;
      if (prefixLocale) {
        const targetUrl = legacyEnFaqTargets.get(slugLower) || \`\${ioOrigin}/faq\`;
        const redirectUrl = new URL(targetUrl);
        redirectUrl.search = url.search;
        return Response.redirect(redirectUrl, 301);
      }
      if (decodedSlug !== slugLower) {
        const targetUrl = ${defaultFaqTargetsVar}.get(slugLower) || \`\${${defaultFaqOriginVar}}/faq\`;
        const redirectUrl = new URL(targetUrl);
        redirectUrl.search = url.search;
        return Response.redirect(redirectUrl, 301);
      }
      if (hasTrailingQuestionMark) {
        const targetUrl = ${defaultFaqTargetsVar}.get(slugLower);
        if (targetUrl) {
          const redirectUrl = new URL(targetUrl);
          redirectUrl.search = url.search;
          return Response.redirect(redirectUrl, 301);
        }
        return notFound();
      }
      if (encodeURIComponent(decodedSlug) !== legacyFaqMatch[2]) {
        return notFound();
      }
    }

    const enRootMatch = url.pathname.match(/^\\/en\\/?$/i);
    if (enRootMatch) {
      const redirectUrl = new URL('/', ioOrigin);
      redirectUrl.search = url.search;
      return Response.redirect(redirectUrl, 301);
    }

    const enSubMatch = url.pathname.match(/^\\/en\\/(.+?)\\/?$/i);
    if (enSubMatch) {
      const rawRest = enSubMatch[1];
      if (!rawRest.startsWith('/')) {
        const subPath = '/' + rawRest;
        if (
          !/[A-Z]/.test(subPath) &&
          !/\\.[a-z0-9]+$/i.test(subPath) &&
          !/^\\/(?:index|404|_not-found|zh|zh-cn|zh-hans|zh-sg|zh-hant|en|ja|ar|vi|th|id|ms)(?:\\/|$)/i.test(
            subPath
          )
        ) {
          const probeUrl = new URL(subPath, url);
          const probe = await env.ASSETS.fetch(new Request(probeUrl, { method: 'GET' }));
          if (probe.body && typeof probe.body.cancel === 'function') {
            await probe.body.cancel();
          }
          if (probe.status === 200) {
            const redirectUrl = new URL(subPath, ioOrigin);
            redirectUrl.search = url.search;
            return Response.redirect(redirectUrl, 301);
          }
        }
      }
      return notFound();
    }
`;
  const fallbackLocalePattern = (noindex ? PREVIEW_FALLBACK_LOCALES : IO_PREFIXED_LOCALES).join('|');
  const worker = `const redirectAuthority = ${JSON.stringify(metadata)};
const redirects = new Map(${redirectEntries});
const cnOrigin = ${JSON.stringify(cnOrigin)};
const ioOrigin = ${JSON.stringify(ioOrigin)};
const legacyCnFaqTargets = new Map(${cnFaqEntries});
const legacyEnFaqTargets = new Map(${enFaqEntries});
const publishedCnPaths = new Set(${cnPublishedEntries});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const target =
      redirects.get(url.pathname) ||
      (url.pathname.startsWith('/docs/') ? redirects.get('/docs/:path*') : undefined);
    if (target) {
      const redirectUrl = new URL(target);
      redirectUrl.pathname = redirectUrl.pathname.replace(
        '/:path*',
        url.pathname.slice('/docs'.length)
      );
      redirectUrl.search = url.search;
      return Response.redirect(redirectUrl, 301);
    }
${legacyRuntimeLogic}
    let response = await env.ASSETS.fetch(request);
    if (response.status === 404) {
      const match = url.pathname.match(/^\\/(?:${fallbackLocalePattern})(?=\\/|$)(.*)$/i);
      if (match) {
        const fallbackUrl = new URL(url);
        fallbackUrl.pathname = match[1] || '/';
        response = await env.ASSETS.fetch(new Request(fallbackUrl, request));
      }
    }
    ${
      noindex
        ? `const headers = new Headers(response.headers);
    if ((headers.get('content-type') || '').includes('text/html')) {
      headers.set('X-Robots-Tag', 'noindex, nofollow');
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });`
        : 'return response;'
    }
  }
};
`;
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, '_worker.js'), worker);
}

function escapeNginxQuoted(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function writeNginxRedirectMap(
  nextDir,
  redirects,
  metadata = {},
  legacyFaqMaps = null,
  variant = 'cn'
) {
  const lines = [
    `# URL Alias Authority: ${metadata.authorityDigest || 'untracked'}; sources=${
      metadata.authoritySourceCount || 0
    }; targets=${metadata.authorityTargetCount || 0}; many-to-one=${
      metadata.authorityManyToOneTargets || 0
    }`,
    'map $uri $locale_redirect_target {',
    '  default "";'
  ];
  const sourceGroups = new Map();
  for (const [source] of redirects) {
    const key = source.toLowerCase();
    const group = sourceGroups.get(key) || [];
    group.push(source);
    sourceGroups.set(key, group);
  }
  const caseSensitiveSources = new Set(
    [...sourceGroups.values()]
      .filter((sources) => new Set(sources).size > 1)
      .flat(),
  );
  const targetPaths = new Set();
  for (const target of redirects.values()) {
    try {
      targetPaths.add(new URL(target).pathname.toLowerCase());
    } catch {
      // Existing non-URL map values are rejected by the edge configuration itself.
    }
  }
  for (const [source] of redirects) {
    if (/[A-Z]/.test(source) || targetPaths.has(source.toLowerCase())) {
      caseSensitiveSources.add(source);
    }
  }
  const escapeRegex = (value) => value.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');

  for (const [source, target] of [...redirects].sort(compareRedirectEntries)) {
    if (source.endsWith('/:path*')) {
      const prefix = escapeRegex(source.slice(0, -'/:path*'.length));
      lines.push(`  ~^${prefix}(/.*)$ "${target.replace('/:path*', '$1')}";`);
      continue;
    }
    const key = caseSensitiveSources.has(source)
      ? `~^${escapeRegex(source)}$`
      : `"${source}"`;
    lines.push(`  ${key} "${target}";`);
  }
  lines.push('}', '');

  const cnOrigin = legacyFaqMaps?.cnUrl || 'https://fastgpt.cn';
  const ioOrigin = legacyFaqMaps?.ioUrl || 'https://fastgpt.io';
  lines.push(
    'map $uri $legacy_faq_slug {',
    '  default "";',
    '  ~*^/(?:(?:zh|zh-cn|zh-hans|zh-sg|en|ja)/)?faq/([^/]*[^/?])\\?*/?$ $1;',
    '}',
    '',
    'map $legacy_faq_slug $legacy_cn_faq_exact_target {',
    '  default "";'
  );
  if (legacyFaqMaps?.cnFaqMap) {
    for (const [slugLower, target] of [...legacyFaqMaps.cnFaqMap].sort(compareRedirectEntries)) {
      lines.push(`  "${escapeNginxQuoted(slugLower)}" "${escapeNginxQuoted(target)}";`);
    }
  }
  lines.push(
    '}',
    '',
    'map $legacy_cn_faq_exact_target $legacy_cn_faq_target {',
    `  "" "${escapeNginxQuoted(`${cnOrigin}/faq`)}";`,
    '  default $legacy_cn_faq_exact_target;',
    '}',
    '',
    'map $legacy_faq_slug $legacy_en_faq_exact_target {',
    '  default "";'
  );
  if (legacyFaqMaps?.enFaqMap) {
    for (const [slugLower, target] of [...legacyFaqMaps.enFaqMap].sort(compareRedirectEntries)) {
      lines.push(`  "${escapeNginxQuoted(slugLower)}" "${escapeNginxQuoted(target)}";`);
    }
  }
  const unprefixedFaqTargetVar =
    variant === 'io' ? '$legacy_en_faq_target' : '$legacy_cn_faq_target';
  const unprefixedFaqExactTargetVar =
    variant === 'io' ? '$legacy_en_faq_exact_target' : '$legacy_cn_faq_exact_target';
  lines.push(
    '}',
    '',
    'map $legacy_en_faq_exact_target $legacy_en_faq_target {',
    `  "" "${escapeNginxQuoted(`${ioOrigin}/faq`)}";`,
    '  default $legacy_en_faq_exact_target;',
    '}',
    '',
    'map $uri $legacy_faq_redirect_target {',
    '  default "";',
    '  ~*^/(?:en|ja)/faq/[^/]+/?$ $legacy_en_faq_target;',
    '  ~*^/(?:zh|zh-cn|zh-hans|zh-sg)/faq/[^/]+/?$ $legacy_cn_faq_target;',
    `  ~^/faq/[^/A-Z]*[A-Z][^/]*/?$ ${unprefixedFaqTargetVar};`,
    `  ~^/faq/[^/]+\\?/?$ ${unprefixedFaqExactTargetVar};`,
    '}',
    '',
    'map $uri $cn_canonical_origin {',
    `  default "${escapeNginxQuoted(cnOrigin)}";`,
    '}',
    ''
  );

  fs.mkdirSync(nextDir, { recursive: true });
  fs.writeFileSync(path.join(nextDir, 'nginx-redirects.conf'), lines.join('\n'));
}

function parseNginxRedirectMap(content) {
  const primaryBlock =
    content.match(/map \$uri \$locale_redirect_target \{([\s\S]*?)^\}/m)?.[1] ?? content;
  const literal = new Map(
    [...primaryBlock.matchAll(/^  "([^"]+)" "([^"]+)";$/gm)].map((match) => [match[1], match[2]]),
  );
  const patterns = [...primaryBlock.matchAll(/^  ~\^(.*)\$ "([^"]+)";$/gm)].map((match) => ({
    pattern: new RegExp(`^${match[1]}$`),
    target: match[2],
  }));

  return {
    get(source) {
      const literalTarget = literal.get(source);
      if (literalTarget !== undefined) return literalTarget;
      for (const { pattern, target } of patterns) {
        const match = source.match(pattern);
        if (match) return target.replace('$1', match[1] || '');
      }
    },
    has(source) {
      return this.get(source) !== undefined;
    },
    get size() {
      return literal.size + patterns.length;
    },
  };
}

function parseWorkerRedirectMap(content) {
  const entries = content.match(/^const redirects = new Map\((\[[^\r\n]*\])\);\r?$/m)?.[1];
  if (!entries) {
    throw new Error('Cloudflare worker has no redirect map');
  }
  return new Map(JSON.parse(entries));
}

module.exports = {
  buildLegacyFaqMaps,
  buildPublishedCrossHostPaths,
  buildRedirects,
  deriveLegacyFiveWordFaqAliases,
  getFaqRedirectProjection,
  getPublishedFaqIds,
  getTechIdentities,
  getTechPaths,
  getTechRoutesToRemove,
  parseNginxRedirectMap,
  parseWorkerRedirectMap,
  writeCloudflareWorker,
  writeNginxRedirectMap
};
