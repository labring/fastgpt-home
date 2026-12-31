const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

test('sitemap uses content dates instead of the build clock', () => {
  const source = read('src/app/sitemap.ts');

  assert.doesNotMatch(source, /new Date\(\s*\)/);
  assert.match(source, /const getLatestDate = \(dates: Date\[\]\)/);
  assert.match(source, /const guideLastModified = getLatestDate\(/);
  assert.match(source, /addEntry\(getGuideCanonicalUrl\(guideLocale\), guideLastModified\)/);
  assert.match(source, /const entry: MetadataRoute\.Sitemap\[number\] = \{ url \};/);
});

test('homepage images declare stable loading and accessibility semantics', () => {
  const hero = read('src/components/home/Hero.tsx');
  const highlights = read('src/components/home/ProductHighlights.tsx');
  const enterprise = read('src/components/enterprise/NormalCardGrid.tsx');

  assert.match(hero, /loading="lazy"/);
  assert.match(hero, /fetchPriority="low"/);
  assert.match(highlights, /style=\{\{ aspectRatio: `\$\{image\.width\} \/ \$\{image\.height\}` \}\}/);
  assert.match(highlights, /width=\{image\.width\}/);
  assert.match(highlights, /height=\{image\.height\}/);
  assert.doesNotMatch(highlights, /sizes=/);
  assert.match(enterprise, /alt=\{item\.title\}/);
});

test('chinese hero locales use the muted autoplaying promo video with poster fallback', () => {
  const assets = read('src/components/home/assets.ts');
  const hero = read('src/components/home/Hero.tsx');
  const player = read('src/components/home/HeroVideoPlayer.tsx');

  assert.match(
    assets,
    /HERO_VIDEO_ZH = 'https:\/\/videos\.fastgpt\.io\/videos\/fastgpt-promo-zh-v1-scrubbed\.mp4'/
  );
  assert.match(assets, /normalizedLocale === 'zh' \|\| normalizedLocale === 'zh-hant'/);
  assert.match(hero, /getHeroVideoAsset\(locale\)/);
  assert.match(hero, /<HeroVideoPlayer/);
  assert.match(hero, /poster=\{heroDashboard\}/);
  assert.match(player, /autoPlay/);
  assert.match(player, /muted/);
  assert.match(player, /loop/);
  assert.match(player, /playsInline/);
  assert.match(player, /prefers-reduced-motion: reduce/);
});

test('feature image dimensions match the layout contract', async () => {
  const images = [
    ['producthighlights-Image1.jpg', 1600, 859],
    ['producthighlights-Image2.jpg', 1600, 859],
    ['producthighlights-Image3.jpg', 1600, 1049],
    ['producthighlights-Image4.jpg', 1600, 1049],
    ['producthighlights-Image5.jpg', 1600, 1049]
  ];

  for (const [name, width, height] of images) {
    const metadata = await sharp(
      path.join(ROOT, 'public/images/home/product/feature-new', name)
    ).metadata();
    assert.equal(metadata.width, width, `${name}: width`);
    assert.equal(metadata.height, height, `${name}: height`);
  }
});

test('root layout and 404 post-build cleanup enforce a single robots meta tag', () => {
  const layout = read('src/app/layout.tsx');
  const cleanScript = read('scripts/clean-locale-output.js');
  const verifyScript = read('scripts/verify-i18n-seo.js');

  assert.match(layout, /robots:\s*\{\s*index:\s*true,\s*follow:\s*true\s*\}/);
  assert.match(cleanScript, /function normalizeNotFoundRobots\(\)/);
  assert.match(cleanScript, /normalizeNotFoundRobots\(\);/);
  assert.match(
    verifyScript,
    /variant === 'preview' \? 'noindex, nofollow' : 'noindex, follow'/
  );
});

test('root layout scopes applicable-device to CN and wires optional search engine verification metas', () => {
  const layout = read('src/app/layout.tsx');

  assert.match(layout, /currentSiteVariant === 'cn'/);
  assert.match(layout, /siteMetadataOther\['applicable-device'\] = 'pc,mobile'/);
  assert.match(layout, /NEXT_PUBLIC_BAIDU_KEY/);
  assert.match(layout, /siteMetadataOther\['baidu-site-verification'\]/);
  assert.match(layout, /NEXT_PUBLIC_GOOGLE_VERIFICATION_ID/);
  assert.match(layout, /siteMetadataOther\['google-site-verification'\]/);
  assert.match(layout, /NEXT_PUBLIC_BING_VERIFICATION/);
  assert.match(layout, /siteMetadataOther\['msvalidate\.01'\]/);
});

test('apple touch icon ships a 180x180 PNG and configures metadata and cache headers', async () => {
  const metadata = await sharp(path.join(ROOT, 'public/apple-touch-icon.png')).metadata();
  assert.equal(metadata.format, 'png');
  assert.equal(metadata.width, 180);
  assert.equal(metadata.height, 180);
  assert.equal(metadata.hasAlpha, false);

  const siteConfig = read('src/config/site.ts');
  assert.match(siteConfig, /icons:\s*\{[^}]*apple:\s*'\/apple-touch-icon\.png'/);
  assert.doesNotMatch(siteConfig, /apple:\s*'\/logo\.svg'/);

  const headers = read('public/_headers');
  const catchAllMatch = headers.match(/\r?\n\/\*\r?\n/);
  const appleHeaderMatch = headers.match(
    /\/apple-touch-icon\.png\r?\n\s+!\s+Cache-Control\r?\n\s+Cache-Control:\s*public, max-age=86400/
  );
  assert.ok(
    appleHeaderMatch,
    'public/_headers must override Cache-Control for /apple-touch-icon.png'
  );
  assert.ok(
    catchAllMatch && appleHeaderMatch.index > catchAllMatch.index,
    '/apple-touch-icon.png rule must follow /* so ! Cache-Control detaches the HTML policy'
  );
});
