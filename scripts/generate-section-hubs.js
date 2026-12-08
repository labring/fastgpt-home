#!/usr/bin/env node
/**
 * generate-section-hubs.js
 *
 * Next.js with `output: 'export'` + `trailingSlash: false` only emits leaf pages
 * (/faq/x.html). Content sections such as /troubleshoot, /tutorial, /deploy …
 * therefore ship as directories with thousands of .html children and **no
 * index.html**, which made nginx bounce /section → /section/ → /section forever.
 *
 * This script writes a lightweight hub index.html for every top-level directory
 * that has .html children but no index page: a crawlable list of its children
 * plus canonical metadata. Run it right after `next build`.
 */
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '..', 'out');
const MAX_LINKS = 300; // keep hub HTML small; sitemap covers the rest

const SKIP = new Set(['_next', 'images', 'fonts']);

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readTitle(file) {
  try {
    const html = fs.readFileSync(file, 'utf8');
    const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (!m) return null;
    return m[1]
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim();
  } catch {
    return null;
  }
}

function build() {
  if (!fs.existsSync(OUT_DIR)) {
    console.log('[section-hubs] no out/ directory, skipping');
    return;
  }

  const baseUrl = process.env.NEXT_PUBLIC_HOME_URL || 'https://fastgpt.io';
  const htmlLang = baseUrl.includes('.cn') ? 'zh-CN' : 'en';

  let created = 0;
  for (const entry of fs.readdirSync(OUT_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const section = entry.name;
    if (SKIP.has(section)) continue;

    const dir = path.join(OUT_DIR, section);
    if (fs.existsSync(path.join(dir, 'index.html'))) continue;
    // Sections that already ship a flat page (e.g. faq.html) must not also get
    // a directory index — that would create a second, unreachable duplicate.
    if (fs.existsSync(path.join(OUT_DIR, `${section}.html`))) continue;

    const children = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.html') && f !== 'index.html');

    if (children.length < 2) continue;

    const items = children
      .slice(0, MAX_LINKS)
      .sort()
      .map((f) => {
        const slug = f.slice(0, -5);
        const title = readTitle(path.join(dir, f)) || slug.replace(/-/g, ' ');
        return { href: `/${section}/${encodeURIComponent(slug)}`, title };
      });

    const total = children.length;
    const shown = items.length;
    const hubTitle = `${section} — FastGPT`;
    const hubUrl = `${baseUrl}/${section}`;

    const listHtml = items
      .map(
        (it) =>
          `      <li><a href="${escapeHtml(it.href)}">${escapeHtml(it.title)}</a></li>`
      )
      .join('\n');

    const more =
      shown < total
        ? `\n    <p>共 ${total} 篇，完整列表见 <a href="${baseUrl}/sitemap.xml">Sitemap</a>。</p>`
        : '';

    const html = `<!doctype html>
<html lang="${htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(hubTitle)}</title>
<meta name="description" content="FastGPT ${escapeHtml(section)} 内容索引，共 ${total} 篇。">
<link rel="canonical" href="${hubUrl}">
</head>
<body>
<main>
  <h1>${escapeHtml(section)}</h1>
  <p>FastGPT ${escapeHtml(section)} 内容索引，共 ${total} 篇。</p>
  <ul>
${listHtml}
  </ul>${more}
</main>
</body>
</html>
`;

    fs.writeFileSync(path.join(dir, 'index.html'), html);
    created += 1;
    console.log(`[section-hubs] wrote /${section}/index.html (${total} children)`);
  }

  console.log(`[section-hubs] done, ${created} hub page(s) created`);
}

build();
