const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const sharp = require('sharp');
const {
  buildRedirects,
  getPublishedFaqIds,
  parseNginxRedirectMap
} = require('./lib/redirects');
const { getCanonicalBaseUrl, resolveSiteVariant } = require('./lib/site-variant');

const rootDir = path.join(__dirname, '..');
const outDir = path.join(rootDir, 'out');
const variant = resolveSiteVariant();
const baseUrl = getCanonicalBaseUrl(variant);
const socialImageUrl = `${baseUrl}/faq-social-preview.png`;
const faqId = getPublishedFaqIds(rootDir).english.find(
  (id) => id === 'how-to-check-the-number',
);
if (!faqId) throw new Error('Missing stable bilingual FAQ fixture in the route registry');
const maxSocialImageBytes = 200_000;

function verifyRedirectProjection(actual, expected, label) {
  assert.equal(actual.size, expected.size, `${label} has an unexpected redirect count`);
  for (const [source, target] of expected) {
    assert.equal(actual.get(source), target, `${label} has an unexpected target for ${source}`);
  }
}

function resolveHtml(route) {
  const relativeRoute = route.replace(/^\//, '');
  const candidates = [
    path.join(outDir, `${relativeRoute}.html`),
    path.join(outDir, relativeRoute, 'index.html')
  ];
  const htmlPath = candidates.find((candidate) => fs.existsSync(candidate));

  assert(htmlPath, `Missing static HTML for ${route}`);
  return fs.readFileSync(htmlPath, 'utf8');
}

function getTags(html, tagName) {
  return html.match(new RegExp(`<${tagName}\\s+[^>]*>`, 'g')) || [];
}

function hasMeta(html, attribute, value, content) {
  return getTags(html, 'meta').some(
    (tag) => tag.includes(`${attribute}="${value}"`) && tag.includes(`content="${content}"`)
  );
}

function verifyFaqPage(route) {
  const html = resolveHtml(route);

  assert(hasMeta(html, 'property', 'og:image', socialImageUrl), `${route} is missing og:image`);
  assert(hasMeta(html, 'property', 'og:image:width', '1200'), `${route} is missing og:image:width`);
  assert(
    hasMeta(html, 'property', 'og:image:height', '630'),
    `${route} is missing og:image:height`
  );
  assert(
    hasMeta(html, 'name', 'twitter:image', socialImageUrl),
    `${route} is missing twitter:image`
  );
  assert(html.includes('"@type":"FAQPage"'), `${route} is missing FAQPage JSON-LD`);
}

function verifyFaqIndexSlimming() {
  const faqHtml = resolveHtml('/faq');
  const faqBytes = Buffer.byteLength(faqHtml, 'utf8');
  assert(
    faqBytes <= 250_000,
    `/faq static HTML exceeds slimming budget: ${faqBytes} bytes (expected <= 250,000)`
  );
  assert(
    faqHtml.includes('/faq/category/deployment-and-security'),
    '/faq HTML must expose crawlable static category hub links'
  );
  const expectedIndexFile =
    variant === 'cn' ? 'faq-index.zh.json' : variant === 'io' ? 'faq-index.en.json' : 'faq-index.zh.json';
  assert(
    fs.existsSync(path.join(outDir, expectedIndexFile)),
    `Missing exported lazy FAQ search index: ${expectedIndexFile}`
  );
}

async function verifyImage() {
  const imagePath = path.join(rootDir, 'public', 'faq-social-preview.png');
  const exportedImagePath = path.join(outDir, 'faq-social-preview.png');
  const metadata = await sharp(imagePath).metadata();
  const { size } = fs.statSync(imagePath);

  assert(fs.existsSync(exportedImagePath), 'Missing exported FAQ social image');
  assert.equal(metadata.width, 1200, 'FAQ social image width must be 1200');
  assert.equal(metadata.height, 630, 'FAQ social image height must be 630');
  assert(
    size < maxSocialImageBytes,
    `FAQ social image must be smaller than ${maxSocialImageBytes} bytes`
  );
  assert.equal(
    fs.statSync(exportedImagePath).size,
    size,
    'Exported FAQ social image must match the source asset'
  );
}

function verifyNginxHeaderCoverage(config) {
  const scopes = [];
  // ponytail: This checks the current multiline blocks; inline blocks need a Nginx parser.
  for (const line of config.split('\n').map((line) => line.trim())) {
    if (line.startsWith('#')) continue;
    if (line.endsWith('{')) {
      scopes.push({ name: line, directives: [] });
    } else if (line === '}') {
      const scope = scopes.pop();
      const isServer = scope.name.startsWith('server ');
      if (isServer || scope.directives.some((directive) => directive.startsWith('add_header '))) {
        const expected = isServer
          ? /^include \/etc\/nginx\/security-headers\.conf;$/
          : /^include \/etc\/nginx\/(?:embeddable-)?security-headers\.conf;$/;
        assert(
          scope.directives.some((directive) => expected.test(directive)),
          `Security headers missing from ${scope.name}`
        );
      }
    } else if (scopes.length) {
      scopes[scopes.length - 1].directives.push(line);
    }
  }
}

function verifyNginxHeaders() {
  const headerConfig = fs.readFileSync(path.join(rootDir, 'nginx-security-headers.conf'), 'utf8');
  const embeddableHeaderConfig = fs.readFileSync(
    path.join(rootDir, 'nginx-embeddable-security-headers.conf'),
    'utf8'
  );
  const nginxConfig = fs.readFileSync(path.join(rootDir, 'nginx.conf'), 'utf8');
  const dockerfile = fs.readFileSync(path.join(rootDir, 'Dockerfile'), 'utf8');
  const requiredHeaders = [
    'Strict-Transport-Security',
    'X-Frame-Options',
    'X-Content-Type-Options',
    'Content-Security-Policy',
    'Referrer-Policy'
  ];

  for (const header of requiredHeaders) {
    assert(headerConfig.includes(`add_header ${header} `), `Missing ${header}`);
  }

  verifyNginxHeaderCoverage(nginxConfig);
  assert(headerConfig.includes('add_header X-Frame-Options "DENY"'), 'Default pages must deny framing');
  assert(
    !embeddableHeaderConfig.includes('X-Frame-Options'),
    'Embeddable pages must not send X-Frame-Options'
  );
  assert(
    embeddableHeaderConfig.includes('frame-ancestors *'),
    'Embeddable pages must allow framing from external pages'
  );
  assert(
    nginxConfig.includes('location ~ ^/(?:contact|(?:en|zh|zh-hant|ja|ar|vi|th|id|ms)/contact)$'),
    'Contact routes must use a dedicated embeddable location'
  );
  assert(
    nginxConfig.includes('include /etc/nginx/embeddable-security-headers.conf;'),
    'Contact routes must use the embeddable security headers'
  );
  assert(
    nginxConfig.includes('location ~ ^/(?:contact/embed|(?:en|zh|zh-hant)/contact/embed)$'),
    'Contact embed routes must use a dedicated embeddable location'
  );

  const cloudflareHeaders = fs.readFileSync(path.join(rootDir, 'public', '_headers'), 'utf8');
  assert(
    cloudflareHeaders.includes('/contact\n  ! X-Frame-Options'),
    'Cloudflare contact rule must detach X-Frame-Options'
  );
  assert(
    cloudflareHeaders.includes('/*/contact\n  ! X-Frame-Options'),
    'Cloudflare localized contact rule must detach X-Frame-Options'
  );
  assert(
    cloudflareHeaders.includes('/contact/embed\n  ! X-Frame-Options'),
    'Cloudflare contact embed rule must detach X-Frame-Options'
  );
  assert(
    cloudflareHeaders.includes('/*/contact/embed\n  ! X-Frame-Options'),
    'Cloudflare localized contact embed rule must detach X-Frame-Options'
  );

  assert(
    nginxConfig.includes('include /etc/nginx/generated-redirects.conf;'),
    'Nginx is missing the generated redirect map'
  );
  assert(
    nginxConfig.includes('absolute_redirect off;'),
    'Nginx must keep relative redirects scheme-safe behind TLS termination'
  );
  assert(
    nginxConfig.includes('location ~ ^(.+)/$ {') &&
      nginxConfig.includes('set $stripped_target $1;') &&
      nginxConfig.includes('if (-f $document_root$stripped_target.html)') &&
      nginxConfig.includes('if (-f $document_root$stripped_target/index.html)') &&
      nginxConfig.includes('return 301 $stripped_target$is_args$args;'),
    'Nginx trailing-slash redirect must gate query-preserving 301s on exported HTML pages'
  );
  assert(
    nginxConfig.includes('return 301 $locale_redirect_target$is_args$args;'),
    'Nginx must preserve query parameters on canonical redirects'
  );
  assert(
    nginxConfig.includes('return 301 $legacy_faq_redirect_target$is_args$args;'),
    'Nginx must redirect legacy uppercase and locale-prefixed FAQ paths'
  );
  assert(
    !nginxConfig.includes('$locale_fallback_path'),
    'Nginx CN runtime must not silently fall back foreign or unknown locale prefixes to 200'
  );
  assert(
    nginxConfig.includes('try_files $uri $uri.html $uri/index.html =404;'),
    'Nginx try_files must check explicit index.html rather than bare directories to avoid redirect loops'
  );
  assert(nginxConfig.includes('map_hash_bucket_size 256;'), 'Nginx map hash bucket is too small');
  assert(nginxConfig.includes('map_hash_max_size 16384;'), 'Nginx map hash table is too small');
  assert(
    dockerfile.includes('Docker publication supports only NEXT_PUBLIC_SITE_VARIANT=cn'),
    'Docker build does not enforce its CN-only publication boundary'
  );
  assert(dockerfile.includes('RUN nginx -t'), 'Docker image does not validate the Nginx config');
  const redirectMap = parseNginxRedirectMap(
    fs.readFileSync(path.join(rootDir, '.next', 'nginx-redirects.conf'), 'utf8')
  );
  const expected = variant === 'cn' ? buildRedirects(rootDir).cnRedirects : new Map();
  verifyRedirectProjection(redirectMap, expected, `${variant} Nginx export`);
}

async function verifyCloudflareRedirects() {
  assert(!fs.existsSync(path.join(outDir, '_redirects')), 'Legacy Cloudflare redirects were exported');
  if (variant === 'cn') return;

  const worker = fs.readFileSync(path.join(outDir, '_worker.js'), 'utf8');
  const encoded = worker.match(/const redirects = new Map\((\[[\s\S]*?\])\);/)?.[1];
  assert(encoded, 'Cloudflare Worker has no redirect map');
  const redirects = new Map(JSON.parse(encoded));
  const expected = variant === 'io' ? buildRedirects(rootDir).ioRedirects : new Map();
  verifyRedirectProjection(redirects, expected, `${variant} Worker export`);
  if (variant === 'preview') {
    assert(worker.includes("X-Robots-Tag', 'noindex, nofollow"));
  } else {
    assert.equal(redirects.get('/wiki'), 'https://fastgpt.cn/wiki', 'Worker must 301 /wiki to fastgpt.cn');
    assert.equal(redirects.get('/en'), 'https://fastgpt.io/', 'Worker must 301 /en to fastgpt.io');
    assert(worker.includes("fallbackUrl.pathname = match[1] || '/';"));
  }

  const context = { Headers, Map, Request, Response, URL };
  vm.runInNewContext(worker.replace('export default', 'globalThis.worker ='), context);
  const requests = [];
  const fallbackProbePath = variant === 'preview' ? '/zh/price?source=locale-fallback-test' : '/ja/price?source=locale-fallback-test';
  const response = await context.worker.fetch(
    new Request(`${baseUrl}${fallbackProbePath}`),
    {
      ASSETS: {
        async fetch(request) {
          const url = new URL(request.url);
          requests.push(`${url.pathname}${url.search}`);
          return url.pathname === '/price'
            ? new Response('default language', { status: 200 })
            : new Response('missing', { status: 404 });
        }
      }
    }
  );
  assert.equal(response.status, 200, 'Worker did not serve the default-language route');
  assert.equal(await response.text(), 'default language');
  assert.deepEqual(requests, [
    fallbackProbePath,
    '/price?source=locale-fallback-test'
  ]);
  if (variant === 'io') {
    const unknownLocaleResponse = await context.worker.fetch(
      new Request(`${baseUrl}/fr/price?source=locale-fallback-test`),
      {
        ASSETS: {
          async fetch(request) {
            const url = new URL(request.url);
            return url.pathname === '/price'
              ? new Response('default language', { status: 200 })
              : new Response('missing', { status: 404 });
          }
        }
      }
    );
    assert.equal(
      unknownLocaleResponse.status,
      404,
      'Unknown locale prefixes must return 404 instead of English fallback 200'
    );
    for (const [reqPath, expectedTarget] of [
      ['/zh?source=locale-redirect-test', 'https://fastgpt.cn/?source=locale-redirect-test'],
      ['/zh-CN?source=locale-redirect-test', 'https://fastgpt.cn/?source=locale-redirect-test'],
      ['/zh-hans?source=locale-redirect-test', 'https://fastgpt.cn/?source=locale-redirect-test'],
      ['/zh-sg?source=locale-redirect-test', 'https://fastgpt.cn/?source=locale-redirect-test'],
      ['/zh/faq?source=locale-redirect-test', 'https://fastgpt.cn/faq?source=locale-redirect-test'],
      ['/zh-hans/faq?source=locale-redirect-test', 'https://fastgpt.cn/faq?source=locale-redirect-test'],
      ['/zh/price?source=locale-redirect-test', 'https://fastgpt.cn/price?source=locale-redirect-test'],
      ['/zh-hans/price?source=locale-redirect-test', 'https://fastgpt.cn/price?source=locale-redirect-test'],
      ['/zh-Hans/price?source=locale-redirect-test', 'https://fastgpt.cn/price?source=locale-redirect-test'],
      ['/zh-sg/price?source=locale-redirect-test', 'https://fastgpt.cn/price?source=locale-redirect-test']
    ]) {
      const zhResponse = await context.worker.fetch(
        new Request(`${baseUrl}${reqPath}`),
        { ASSETS: { async fetch() { return new Response('unexpected', { status: 500 }); } } }
      );
      assert.equal(zhResponse.status, 301, `Expected 301 for ${reqPath}`);
      assert.equal(zhResponse.headers.get('location'), expectedTarget, `Location mismatch for ${reqPath}`);
    }
    const unpublishedZhHansResponse = await context.worker.fetch(
      new Request(`${baseUrl}/zh-hans/definitely-unpublished`),
      { ASSETS: { async fetch() { return new Response('Not Found', { status: 404 }); } } }
    );
    assert.equal(
      unpublishedZhHansResponse.status,
      404,
      'Unpublished /zh-hans/* routes must return local 404'
    );
    const enSubResponse = await context.worker.fetch(
      new Request(`${baseUrl}/en/price?source=locale-redirect-test`),
      {
        ASSETS: {
          async fetch(request) {
            const url = new URL(request.url);
            return url.pathname === '/price'
              ? new Response('default language', { status: 200 })
              : new Response('missing', { status: 404 });
          }
        }
      }
    );
    assert.equal(enSubResponse.status, 301, 'Published /en/* routes must 301 to canonical IO path');
    assert.equal(
      enSubResponse.headers.get('location'),
      'https://fastgpt.io/price?source=locale-redirect-test'
    );
    const unpublishedEnResponse = await context.worker.fetch(
      new Request(`${baseUrl}/en/definitely-unpublished`),
      { ASSETS: { async fetch() { return new Response('Not Found', { status: 404 }); } } }
    );
    assert.equal(
      unpublishedEnResponse.status,
      404,
      'Unpublished /en/* routes must return local 404'
    );
    const legacyFaqResponse = await context.worker.fetch(
      new Request(`${baseUrl}/en/faq/How-to-Check-the-Number?utm_source=test`),
      { ASSETS: { async fetch() { return new Response('unexpected', { status: 500 }); } } }
    );
    assert.equal(legacyFaqResponse.status, 301);
    assert.equal(
      legacyFaqResponse.headers.get('location'),
      'https://fastgpt.io/faq/how-to-check-the-number?utm_source=test'
    );
  }
  if (variant === 'preview') {
    const previewHtml = await context.worker.fetch(new Request(`${baseUrl}/en/contact`), {
      ASSETS: {
        async fetch() {
          return new Response('<html>Preview</html>', {
            headers: { 'content-type': 'text/html; charset=utf-8' }
          });
        }
      }
    });
    assert.equal(previewHtml.status, 200);
    assert.equal(previewHtml.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  }
}

async function main() {
  await verifyImage();
  verifyNginxHeaders();
  await verifyCloudflareRedirects();

  verifyFaqPage('/faq');
  verifyFaqIndexSlimming();
  verifyFaqPage('/faq/category/deployment-and-security');
  verifyFaqPage(`/faq/${faqId}`);

  console.log(`P0 verification passed for ${baseUrl}`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = { verifyNginxHeaderCoverage };
