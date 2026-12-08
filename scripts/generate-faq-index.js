#!/usr/bin/env node
/**
 * Generate compact static FAQ search/filter indexes for client-side lazy loading:
 *   - public/faq-index.zh.json
 *   - public/faq-index.en.json
 *
 * Keeps the /faq SSR HTML slim (initial 30 items + static category hub links)
 * while allowing full-catalog search, category filtering, and infinite scroll
 * without embedding all 1,400+ FAQ items in the initial HTML payload.
 */

const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const ANSWER_SNIPPET_LIMIT = 120;

const moduleCache = new Map();

function loadTsModule(absolutePath) {
  const resolved = ['', '.ts', '.json']
    .map((ext) => absolutePath + ext)
    .find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
  if (!resolved) {
    throw new Error(`Cannot resolve FAQ module: ${absolutePath}`);
  }
  if (moduleCache.has(resolved)) return moduleCache.get(resolved);
  if (resolved.endsWith('.json')) {
    const parsed = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    moduleCache.set(resolved, parsed);
    return parsed;
  }

  const source = fs.readFileSync(resolved, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      resolveJsonModule: true
    },
    fileName: resolved
  }).outputText;

  const mod = { exports: {} };
  moduleCache.set(resolved, mod.exports);
  const localRequire = (specifier) => {
    if (specifier.startsWith('./') || specifier.startsWith('../')) {
      return loadTsModule(path.resolve(path.dirname(resolved), specifier));
    }
    return require(specifier);
  };
  const fn = new Function('require', 'module', 'exports', transpiled);
  fn(localRequire, mod, mod.exports);
  moduleCache.set(resolved, mod.exports);
  return mod.exports;
}

function buildCompactCatalog(entries) {
  return entries.map(([id, item]) => ({
    id,
    category: item.Category,
    question: item.Question,
    answer: item.Answers.substring(0, ANSWER_SNIPPET_LIMIT)
  }));
}

function writeIfChanged(filePath, content) {
  const previous = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null;
  if (previous === content) return false;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

function generateFaqIndexes(rootDir = ROOT) {
  const { faqZh } = loadTsModule(path.join(rootDir, 'src/faq/zh.ts'));
  const { faq: faqEn } = loadTsModule(path.join(rootDir, 'src/faq/en.ts'));
  const { applyLegacyCategoryOverlay } = loadTsModule(
    path.join(rootDir, 'src/faq/legacyCategories.ts')
  );
  const routeRegistry = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'src/faq/generated-en-route-registry.json'), 'utf8')
  );

  const zhOverlay = applyLegacyCategoryOverlay(faqZh, 'zh');
  const enOverlay = applyLegacyCategoryOverlay(faqEn, 'en');
  const enCanonicalEntries = routeRegistry.records.map((record) => {
    const item = enOverlay[record.contentId];
    if (!item) {
      throw new Error(`Missing English FAQ entry for ${record.contentId}`);
    }
    return [record.canonicalSlug, item];
  });

  const zhIndex = buildCompactCatalog(Object.entries(zhOverlay));
  const enIndex = buildCompactCatalog(enCanonicalEntries);

  const zhPath = path.join(rootDir, 'public/faq-index.zh.json');
  const enPath = path.join(rootDir, 'public/faq-index.en.json');
  const zhUpdated = writeIfChanged(zhPath, JSON.stringify(zhIndex));
  const enUpdated = writeIfChanged(enPath, JSON.stringify(enIndex));

  console.log(
    `[generate-faq-index] zh=${zhIndex.length} (${fs.statSync(zhPath).size} B, updated=${zhUpdated}); ` +
      `en=${enIndex.length} (${fs.statSync(enPath).size} B, updated=${enUpdated})`
  );
  return { zhCount: zhIndex.length, enCount: enIndex.length };
}

if (require.main === module) {
  generateFaqIndexes();
}

module.exports = { generateFaqIndexes };
