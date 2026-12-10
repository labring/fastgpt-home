#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {
  buildRedirects,
  getTechIdentities,
  getPublishedFaqIds,
  parseNginxRedirectMap,
  parseWorkerRedirectMap
} = require('./lib/redirects');
const {
  INDEXNOW_KEYS,
  getCanonicalBaseUrl,
  getDefaultLocale,
  getPublishedLocaleCodes,
  getProductionBaseUrls,
  resolveSiteVariant
} = require('./lib/site-variant');
const { locales } = require('../src/config/site-routing.json');
const guideRegistry = require('../src/content/guides/registry.json').entries;

const rootDir = path.join(__dirname, '..');
const outDir = path.join(rootDir, 'out');
const variant = resolveSiteVariant();
const defaultLocale = getDefaultLocale(variant);
const baseUrls = getProductionBaseUrls();
const baseUrl = getCanonicalBaseUrl(variant);
const techPath = '/guide/private-deployment-topology';
const compareSlugs = [
  'dify-vs-fastgpt',
  'ragflow-vs-fastgpt',
  'maxkb-vs-fastgpt',
  'self-build-vs-platform'
];
const pageLanguages = ['en', 'zh-CN', 'zh-Hant', 'ja', 'ar', 'vi', 'th', 'id', 'ms'];
const faqLanguages = ['en', 'zh-CN'];
const contactLanguages = ['en', 'zh-CN', 'zh-Hant'];
const htmlLangs = Object.fromEntries(
  Object.values(locales).map((locale) => [locale.hreflang, locale.htmlLang])
);
const localePaths = {
  en: '',
  'zh-CN': '',
  'zh-Hant': '/zh-hant',
  ja: '/ja',
  ar: '/ar',
  vi: '/vi',
  th: '/th',
  id: '/id',
  ms: '/ms'
};
const siteLocaleCodes = getPublishedLocaleCodes(variant);
const faqId = getPublishedFaqIds(rootDir).english.find(
  (id) => id === 'how-to-check-the-number',
);
if (!faqId) throw new Error('Missing stable bilingual FAQ fixture in the route registry');

function read(relativePath) {
  return fs.readFileSync(path.join(rootDir, relativePath), 'utf8');
}

function resolveHtmlPath(route) {
  const relativeRoute = route.replace(/^\/+|\/+$/g, '');
  const candidates = relativeRoute
    ? [path.join(outDir, `${relativeRoute}.html`), path.join(outDir, relativeRoute, 'index.html')]
    : [path.join(outDir, 'index.html')];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

function resolveHtml(route) {
  const htmlPath = resolveHtmlPath(route);
  assert(htmlPath, `Missing static HTML for ${route}`);
  return fs.readFileSync(htmlPath, 'utf8');
}

function getTags(html, tagName) {
  return html.match(new RegExp(`<${tagName}\\b[^>]*>`, 'gi')) || [];
}

function getAttribute(tag, attribute) {
  return tag.match(new RegExp(`\\s${attribute}="([^"]*)"`, 'i'))?.[1];
}

function getTitle(html) {
  return html.match(/<title>([^<]+)<\/title>/i)?.[1] || '';
}

function getMetaDescription(html) {
  const meta = getTags(html, 'meta').find((tag) => getAttribute(tag, 'name') === 'description');
  return getAttribute(meta || '', 'content') || '';
}

function getHtmlLang(html) {
  return getAttribute(getTags(html, 'html')[0] || '', 'lang') || '';
}

function getRobots(html) {
  const meta = getTags(html, 'meta').find((tag) => getAttribute(tag, 'name') === 'robots');
  return getAttribute(meta || '', 'content') || '';
}

function getCanonical(html, route) {
  const tag = getTags(html, 'link').find(
    (candidate) => getAttribute(candidate, 'rel') === 'canonical'
  );
  assert(tag, `Missing canonical for ${route}`);
  return getAttribute(tag, 'href');
}

function getAlternates(html) {
  return Object.fromEntries(
    getTags(html, 'link')
      .filter((tag) => getAttribute(tag, 'rel') === 'alternate')
      .map((tag) => [getAttribute(tag, 'hreflang'), getAttribute(tag, 'href')])
      .filter(([language, href]) => language && href)
  );
}

function expectedLocaleUrl(language, pathSuffix = '') {
  if (language === 'zh-CN' || language === 'zh' || language === 'zh-Hans') {
    return `${baseUrls.cn}${pathSuffix || '/'}`;
  }
  if (language === 'en') return `${baseUrls.io}${pathSuffix || '/'}`;
  return `${baseUrls.io}${localePaths[language]}${pathSuffix}`;
}

function normalizeUrl(url) {
  return url ? new URL(url).href : url;
}

function verifyPage(route, locale, pathSuffix, languages) {
  const html = resolveHtml(route);
  assert.equal(
    getHtmlLang(html),
    htmlLangs[locale] || locale,
    `${route} has an unexpected html lang`
  );
  assert.equal(
    normalizeUrl(getCanonical(html, route)),
    normalizeUrl(expectedLocaleUrl(locale, pathSuffix)),
    `Unexpected canonical for ${route}`
  );

  const alternates = getAlternates(html);
  const expectedAlternateLanguages = [
    ...languages,
    ...(languages.includes('zh-CN') ? ['zh', 'zh-Hans'] : []),
    ...(languages.includes('en') ? ['x-default'] : [])
  ].sort();
  assert.deepEqual(
    Object.keys(alternates).sort(),
    expectedAlternateLanguages,
    `${route} has an unexpected alternate set`
  );
  for (const language of [
    ...languages,
    ...(languages.includes('zh-CN') ? ['zh', 'zh-Hans'] : [])
  ]) {
    assert.equal(
      normalizeUrl(alternates[language]),
      normalizeUrl(expectedLocaleUrl(language, pathSuffix)),
      `${route} has an unexpected ${language} alternate`
    );
  }
  assert.equal(
    normalizeUrl(alternates['x-default']),
    languages.includes('en') ? normalizeUrl(expectedLocaleUrl('en', pathSuffix)) : undefined,
    `${route} has an unexpected x-default alternate`
  );

  assert.equal(
    getRobots(html),
    variant === 'preview' ? 'noindex, nofollow' : 'index, follow',
    `${route} has an unexpected robots policy`
  );
}

// Compare server-rendered navigation with each page's published translation set.
function verifyLanguageLinks() {
  const routes = ['/', '/price', '/faq', `/faq/${faqId}`, '/contact', '/compare', '/compare/dify-vs-fastgpt'];
  const guideSlug = guideRegistry[0].slug;
  const contentLocales = variant === 'preview' ? ['zh', 'en'] : [defaultLocale];
  for (const locale of contentLocales) {
    const prefix = variant === 'preview' ? `/${locale}` : '';
    routes.push(`${prefix}/guide`, `${prefix}/guide/${guideSlug}`, `${prefix}/tech-center`);
    if (resolveHtmlPath(`${prefix}/tech-center/page/2`)) routes.push(`${prefix}/tech-center/page/2`);
    const article = getTechIdentities(rootDir).find((entry) => entry.locale === locale);
    if (article) routes.push(`${prefix}${article.canonicalPath}`);
  }
  if (variant !== 'cn') routes.push('/ja', '/zh-hant/contact');

  for (const route of routes) {
    const html = resolveHtml(route);
    const alternates = getAlternates(html);
    delete alternates['x-default'];
    delete alternates.zh;
    delete alternates['zh-Hans'];
    const anchors = getTags(html, 'a').filter((tag) => getAttribute(tag, 'data-language-switch'));
    const actual = {};
    for (const anchor of anchors) {
      const language = getAttribute(anchor, 'hreflang');
      const href = getAttribute(anchor, 'href');
      assert(!href.includes('__fg_lang'), `${route}: static choice marker`);
      let canonical = href;
      if (variant === 'preview') {
        assert(href.startsWith('/') && !href.startsWith('//'), `${route}: preview left its origin`);
        const targetPath = new URL(href, 'https://preview.invalid').pathname;
        assert(resolveHtmlPath(targetPath), `${route}: missing preview translation ${href}`);
        const segments = targetPath.split('/');
        if (Object.hasOwn(locales, segments[1])) segments.splice(1, 1);
        const code = getAttribute(anchor, 'data-language-switch');
        const prefix = code === 'en' || code === 'zh' ? '' : `/${code}`;
        const pagePath = segments.join('/');
        canonical = `${baseUrls[locales[code].owner]}${prefix}${pagePath === '/' ? (prefix ? '' : '/') : pagePath}`;
      }
      assert.equal(normalizeUrl(canonical), normalizeUrl(alternates[language]), `${route}: ${language} navigation differs from hreflang`);
      actual[language] = canonical;
    }
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(alternates).length > 1 ? Object.keys(alternates).sort() : [], `${route}: incomplete language navigation`);
  }
}

function verifyRobotsFile() {
  const robots = fs.readFileSync(path.join(outDir, 'robots.txt'), 'utf8');
  assert(/User-Agent:\s*\*/i.test(robots), 'robots.txt must define a wildcard crawler rule');
  assert(robots.includes('Allow: /'), 'robots.txt must allow crawling');
  assert(!robots.includes('Disallow: /'), 'robots.txt must allow production metadata discovery');
  assert(!/^Host:/im.test(robots), 'robots.txt must not emit the obsolete Host directive');
  assert.equal(
    robots.includes('Sitemap:'),
    variant !== 'preview',
    'robots.txt has an unexpected sitemap declaration'
  );
}

function verifyIndexNowKeyFile() {
  for (const [owner, key] of Object.entries(INDEXNOW_KEYS)) {
    const keyPath = path.join(outDir, `${key}.txt`);
    if (owner === variant) {
      assert(
        fs.existsSync(keyPath) && fs.statSync(keyPath).isFile(),
        `Missing IndexNow key file for ${variant}: ${key}.txt`
      );
      assert.equal(fs.readFileSync(keyPath, 'utf8'), key, `IndexNow key ${key}.txt mismatch`);
    } else {
      assert(!fs.existsSync(keyPath), `${variant} build must not expose ${key}.txt`);
    }
  }
}

function parseWorkerRedirects() {
  const workerPath = path.join(outDir, '_worker.js');
  assert(fs.existsSync(workerPath), 'Missing Cloudflare worker');
  const worker = fs.readFileSync(workerPath, 'utf8');
  return { redirects: parseWorkerRedirectMap(worker), worker };
}

function parseNginxRedirects() {
  return parseNginxRedirectMap(read('.next/nginx-redirects.conf'));
}

function verifyRedirectProjection(actual, expected, label) {
  assert.equal(actual.size, expected.size, `${label} has an unexpected redirect count`);
  for (const [source, target] of expected) {
    assert.equal(actual.get(source), target, `${label} has an unexpected target for ${source}`);
  }
}

async function verifyRedirects() {
  assert(!fs.existsSync(path.join(outDir, '_redirects')), 'Legacy Cloudflare redirects were exported');

  const projection = buildRedirects(rootDir);
  const nginxRedirects = parseNginxRedirects();
  if (variant === 'cn') {
    verifyRedirectProjection(nginxRedirects, projection.cnRedirects, 'CN Nginx export');
    return;
  }

  verifyRedirectProjection(nginxRedirects, new Map(), `${variant} Nginx export`);
  const { redirects, worker } = parseWorkerRedirects();
  verifyRedirectProjection(
    redirects,
    variant === 'io' ? projection.ioRedirects : new Map(),
    `${variant} Worker export`
  );

  if (variant === 'preview') {
    assert(worker.includes("X-Robots-Tag', 'noindex, nofollow"));
    return;
  }

  assert.equal(redirects.get('/wiki'), `${baseUrls.cn}/wiki`, 'Worker must redirect /wiki to CN');
  assert.equal(redirects.get('/en'), `${baseUrls.io}/`, 'Worker must redirect /en to IO');
  assert(!redirects.has('/ja/faq'), 'Worker redirects an unpublished Japanese FAQ');
  assert(!redirects.has('/ja/contact'), 'Worker redirects an unpublished Japanese Contact');
  assert(worker.includes('fallbackUrl.pathname = match[1] || \'/\''));

  const context = { Headers, Map, Request, Response, URL };
  vm.runInNewContext(worker.replace('export default', 'globalThis.worker ='), context);
  for (const [reqPath, expectedTarget] of [
    ['/zh', `${baseUrls.cn}/`],
    ['/zh-CN', `${baseUrls.cn}/`],
    ['/zh-hans', `${baseUrls.cn}/`],
    ['/zh-sg', `${baseUrls.cn}/`],
    ['/zh/faq', `${baseUrls.cn}/faq`],
    ['/zh-hans/faq', `${baseUrls.cn}/faq`]
  ]) {
    const response = await context.worker.fetch(new Request(`${baseUrls.io}${reqPath}`), {
      ASSETS: { async fetch() { return new Response('unexpected', { status: 500 }); } }
    });
    assert.equal(response.status, 301, `Worker must redirect ${reqPath} to CN`);
    assert.equal(
      response.headers.get('location'),
      expectedTarget,
      `Worker redirect target mismatch for ${reqPath}`
    );
  }
}

function verifyPublishedRoutes() {
  assert.equal(Boolean(resolveHtmlPath('/zh')), variant === 'cn' || variant === 'preview');
  assert.equal(Boolean(resolveHtmlPath('/ja')), variant === 'io' || variant === 'preview');
  assert(!resolveHtmlPath('/ja/faq'), 'Japanese FAQ must resolve as a real 404');
  assert.equal(
    Boolean(resolveHtmlPath('/ja/contact')),
    variant === 'io' || variant === 'preview',
    'Japanese Contact must be generated for international variants and absent from the CN build'
  );
  assert(!resolveHtmlPath('/ja/tech-center'), 'Japanese technical center must resolve as a real 404');
  assert.equal(Boolean(resolveHtmlPath('/zh/contact')), variant === 'cn' || variant === 'preview');
  assert.equal(
    Boolean(resolveHtmlPath('/zh-hant/contact')),
    variant === 'io' || variant === 'preview'
  );
  assert.equal(Boolean(resolveHtmlPath('/tech-center')), variant !== 'preview');
  assert.equal(Boolean(resolveHtmlPath('/zh/tech-center')), variant === 'preview');
  assert.equal(Boolean(resolveHtmlPath('/en/tech-center')), variant === 'preview');
  assert.equal(Boolean(resolveHtmlPath(techPath)), variant === 'cn');
  assert.equal(Boolean(resolveHtmlPath(`/zh${techPath}`)), variant === 'preview');
  for (const identity of getTechIdentities(rootDir)) {
    assert.equal(
      Boolean(resolveHtmlPath(identity.sourcePath)),
      variant === 'preview',
      `Unexpected Technical review route state: ${identity.sourcePath}`
    );
  }
}

function verifyNotFoundFallback() {
  const html = resolveHtml('/404');
  const robots = getTags(html, 'meta').filter((tag) => getAttribute(tag, 'name') === 'robots');
  const selector = `html${siteLocaleCodes
    .filter((locale) => locale !== defaultLocale)
    .map((locale) => `:not(:lang(${locale}))`)
    .join('')} .not-found-locale-${defaultLocale},`;
  assert.equal(robots.length, 1, '404 page must emit exactly one robots meta tag');
  assert.equal(
    getAttribute(robots[0], 'content'),
    variant === 'preview' ? 'noindex, nofollow' : 'noindex, follow',
    '404 robots policy'
  );
  assert.equal(
    html.includes('<title>页面未找到 - FastGPT</title>'),
    true,
    '404 title'
  );
  assert(html.includes(selector), `404 page is missing the ${defaultLocale} fallback selector`);
}

function verifyContactExperience() {
  const defaultContactHtml = resolveHtml('/contact');
  assert.equal(
    defaultContactHtml.includes('aria-label="Switch language"'),
    true,
    'Default Contact page has an unexpected language switcher state'
  );

  if (variant === 'cn') return;

  const traditionalContactHtml = resolveHtml('/zh-hant/contact');
  const japaneseContactHtml = resolveHtml('/ja/contact');
  assert(
    japaneseContactHtml.includes('Contact Us'),
    'Japanese Contact must fall back to the English Contact copy'
  );
  if (process.env.NEXT_PUBLIC_CRM_API_URL) {
    for (const expectedCopy of [
      'placeholder="請輸入姓名"',
      'placeholder="請輸入手機號碼或電子郵件"',
      'placeholder="請輸入公司名稱"',
      '>通路合作</span>',
      '留言內容'
    ]) {
      assert(
        traditionalContactHtml.includes(expectedCopy),
        `Traditional Chinese Contact is missing ${expectedCopy}`
      );
    }
  } else if (variant === 'preview') {
    assert(
      traditionalContactHtml.includes('data-crm-preview="true"'),
      'Preview Traditional Chinese Contact is missing its disabled CRM notice'
    );
  } else {
    assert(
      traditionalContactHtml.includes('data-crm-config-error="true"'),
      'Traditional Chinese Contact has an unexpected unconfigured state'
    );
  }
  assert(
    traditionalContactHtml.includes('aria-label="Switch language"'),
    'Traditional Chinese Contact is missing its language switcher'
  );

  if (variant === 'preview') {
    assert(
      resolveHtml('/zh/contact').includes('aria-label="Switch language"'),
      'Preview Simplified Chinese Contact is missing its language switcher'
    );
  }
}

function verifyCompareMetadataLengths() {
  if (variant === 'cn') return;
  for (const route of ['/compare', ...compareSlugs.map((slug) => `/compare/${slug}`)]) {
    const html = resolveHtml(route);
    const title = getTitle(html);
    const description = getMetaDescription(html);
    assert(title.length >= 50 && title.length <= 60, `${route} title length is ${title.length}`);
    assert(
      description.length >= 150 && description.length <= 160,
      `${route} description length is ${description.length}`
    );
  }
}

async function main() {
  verifyRobotsFile();
  verifyIndexNowKeyFile();
  await verifyRedirects();
  verifyPublishedRoutes();
  verifyNotFoundFallback();
  verifyContactExperience();
  verifyLanguageLinks();

  const rootLocale = defaultLocale === 'zh' ? 'zh-CN' : 'en';
  verifyPage('/', rootLocale, '', pageLanguages);
  verifyPage('/price', rootLocale, '/price', pageLanguages);
  verifyPage('/faq', rootLocale, '/faq', faqLanguages);
  verifyPage(`/faq/${faqId}`, rootLocale, `/faq/${faqId}`, faqLanguages);
  verifyPage('/compare', rootLocale, '/compare', faqLanguages);
  verifyPage('/contact', rootLocale, '/contact', contactLanguages);

  const contactHtml = resolveHtml('/contact');
  assert(
    /<a[^>]+href="\/"[^>]+aria-label="FastGPT Home"/.test(contactHtml) ||
      /<a[^>]+aria-label="FastGPT Home"[^>]+href="\/"/.test(contactHtml),
    'Default Contact page has an unexpected home link'
  );

  if (variant !== 'cn') {
    const japaneseHomeHtml = resolveHtml('/ja');
    assert(japaneseHomeHtml.includes('href="/contact"'));
    assert(!japaneseHomeHtml.includes('href="/ja/contact"'));
  }

  if (variant === 'preview') {
    verifyPage('/zh', 'zh-CN', '', pageLanguages);
    verifyPage('/ja', 'ja', '', pageLanguages);
    verifyPage('/zh/price', 'zh-CN', '/price', pageLanguages);
    verifyPage('/zh/faq', 'zh-CN', '/faq', faqLanguages);
    verifyPage('/zh/compare', 'zh-CN', '/compare', faqLanguages);
    verifyPage('/zh/contact', 'zh-CN', '/contact', contactLanguages);
    verifyPage('/zh-hant/contact', 'zh-Hant', '/contact', contactLanguages);
    const techHtml = resolveHtml('/zh/tech-center');
    assert.equal(getCanonical(techHtml, '/zh/tech-center'), `${baseUrls.cn}/tech-center`);
    assert.equal(getRobots(techHtml), 'noindex, nofollow');
    const englishTechHtml = resolveHtml('/en/tech-center');
    assert.equal(getCanonical(englishTechHtml, '/en/tech-center'), `${baseUrls.io}/tech-center`);
    assert.equal(getRobots(englishTechHtml), 'noindex, nofollow');

    const techArticleHtml = resolveHtml(`/zh${techPath}`);
    assert.equal(getCanonical(techArticleHtml, `/zh${techPath}`), `${baseUrls.cn}${techPath}`);
    assert.equal(getRobots(techArticleHtml), 'noindex, nofollow');
    assert(techArticleHtml.includes('href="/zh/tutorial/fastgpt-self-host-config"'));
  } else if (variant === 'cn') {
    const legacyContactHtml = resolveHtml('/zh/contact');
    assert.equal(getCanonical(legacyContactHtml, '/zh/contact'), `${baseUrls.cn}/contact`);
    assert.equal(getRobots(legacyContactHtml), 'index, follow');
    const techArticleHtml = resolveHtml(techPath);
    assert.equal(getCanonical(techArticleHtml, techPath), `${baseUrls.cn}${techPath}`);
    assert(techArticleHtml.includes('href="/tutorial/fastgpt-self-host-config"'));
  } else {
    verifyPage('/zh-hant/contact', 'zh-Hant', '/contact', contactLanguages);
  }

  verifyCompareMetadataLengths();
  console.log(`i18n SEO verification passed for ${variant} (${baseUrl})`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
