#!/usr/bin/env node
/**
 * Baidu ordinary indexing (普通收录) incremental push CLI for fastgpt.cn (cn).
 * Reuses the pre-deploy sitemap snapshot produced for IndexNow and filters out
 * low-value programmatic industry/combo subpages by default to preserve daily quota.
 *
 * Usage:
 *   BAIDU_PUSH_TOKEN=... node scripts/submit-baidu.js --diff --variant cn --out-dir <dir> --before <file> [--max-urls 100] [--dry-run]
 *   BAIDU_PUSH_TOKEN=... node scripts/submit-baidu.js --submit --variant cn --urls "https://fastgpt.cn/..." [--max-urls 100] [--dry-run]
 */

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { getProductionBaseUrls } = require('./lib/site-variant');
const {
  diffSitemaps,
  fetchWithRetry,
  isEligibleUrl,
  isIndustryUrl,
  loadSitemap
} = require('./submit-indexnow');

// Baidu push API serves valid TLS only on other domains; data.zz.baidu.com uses HTTP.
const BAIDU_PUSH_ENDPOINT = 'http://data.zz.baidu.com/urls';
const DEFAULT_MAX_URLS = 100;
const HARD_MAX_URLS = 2_000;

function isComboUrl(url) {
  const segments = new URL(url).pathname.split('/').filter(Boolean);
  return segments.includes('combo');
}

function isLowValueBaiduUrl(url) {
  return isIndustryUrl(url) || isComboUrl(url);
}

function getBaiduPriorityRank(url) {
  const pathname = new URL(url).pathname.replace(/\/+$/, '') || '/';
  if (
    pathname === '/' ||
    pathname === '/price' ||
    pathname === '/enterprise' ||
    pathname === '/compare' ||
    pathname.startsWith('/compare/') ||
    pathname === '/customers' ||
    pathname.startsWith('/customers/')
  ) {
    return 0;
  }
  if (
    pathname.startsWith('/blog/') ||
    pathname === '/blog' ||
    pathname.startsWith('/guide/') ||
    pathname === '/guide' ||
    pathname.startsWith('/deploy/') ||
    pathname.startsWith('/troubleshoot/')
  ) {
    return 1;
  }
  return 2;
}

function selectBaiduUrls(
  urls,
  host,
  { maxUrls = DEFAULT_MAX_URLS, includeLowValue = false } = {}
) {
  const limit = Number.isInteger(maxUrls) && maxUrls > 0 ? Math.min(maxUrls, HARD_MAX_URLS) : DEFAULT_MAX_URLS;
  const seen = new Set();
  const eligible = [];
  let filteredOut = 0;

  for (const rawUrl of urls) {
    const url = String(rawUrl || '').trim();
    if (!url || seen.has(url) || !isEligibleUrl(url, host)) continue;
    seen.add(url);
    if (!includeLowValue && isLowValueBaiduUrl(url)) {
      filteredOut += 1;
      continue;
    }
    eligible.push(url);
  }

  eligible.sort((left, right) => getBaiduPriorityRank(left) - getBaiduPriorityRank(right));
  const capped = eligible.slice(0, limit);
  return {
    urls: capped,
    total: eligible.length,
    truncated: eligible.length - capped.length,
    filteredOut
  };
}

function redactToken(message, token) {
  let text = String(message || '');
  text = text.replace(/([?&]token=)[^&\s]+/gi, '$1<redacted>');
  if (token) {
    text = text.replaceAll(token, '<redacted>');
  }
  return text;
}

async function postBaiduPush({
  site,
  token,
  urls,
  endpoint = BAIDU_PUSH_ENDPOINT,
  dryRun = false,
  ...fetchOpts
}) {
  if (!urls.length) {
    return { status: 'skipped', planned: 0, submitted: 0, remain: null, httpStatus: null };
  }
  if (urls.length > HARD_MAX_URLS) {
    throw new Error(`Baidu push batch limit is ${HARD_MAX_URLS}, received ${urls.length}`);
  }
  if (dryRun) {
    return { status: 'dry-run', planned: urls.length, submitted: 0, remain: null, httpStatus: null };
  }
  const cleanToken = String(token || '').trim();
  if (!cleanToken) {
    return {
      status: 'skipped-no-token',
      planned: urls.length,
      submitted: 0,
      remain: null,
      httpStatus: null
    };
  }

  const targetUrl = `${endpoint}?site=${encodeURIComponent(site)}&token=${encodeURIComponent(cleanToken)}`;
  try {
    const response = await fetchWithRetry(
      targetUrl,
      {
        method: 'POST',
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'user-agent': 'FastGPT-BaiduPush-CI/1.0'
        },
        body: `${urls.join('\n')}\n`
      },
      { retryDelayMs: 1_000, ...fetchOpts }
    );
    const body = await response.json().catch(() => ({}));
    return {
      status: 'submitted',
      planned: urls.length,
      submitted: typeof body.success === 'number' ? body.success : urls.length,
      remain: typeof body.remain === 'number' ? body.remain : null,
      notSameSite: Array.isArray(body.not_same_site) ? body.not_same_site.length : 0,
      notValid: Array.isArray(body.not_valid) ? body.not_valid.length : 0,
      httpStatus: response.status
    };
  } catch (error) {
    return {
      status: 'failed',
      planned: urls.length,
      submitted: 0,
      remain: null,
      httpStatus: error.status ?? null,
      error: redactToken(error.message, cleanToken)
    };
  }
}

async function main(argv = process.argv.slice(2), deps = {}) {
  const { values } = parseArgs({
    args: argv,
    strict: true,
    allowPositionals: false,
    options: {
      diff: { type: 'boolean' },
      submit: { type: 'boolean' },
      variant: { type: 'string' },
      'out-dir': { type: 'string' },
      before: { type: 'string' },
      urls: { type: 'string' },
      'max-urls': { type: 'string' },
      'include-low-value': { type: 'boolean' },
      token: { type: 'string' },
      'require-token': { type: 'boolean' },
      'dry-run': { type: 'boolean' }
    }
  });

  const modes = ['diff', 'submit'].filter((name) => values[name]);
  if (modes.length !== 1) throw new Error('Specify exactly one mode: --diff or --submit');
  const mode = modes[0];
  if (values.variant !== 'cn') {
    throw new Error('Baidu ordinary push only supports --variant cn');
  }

  let maxUrls = DEFAULT_MAX_URLS;
  if (values['max-urls'] !== undefined) {
    const parsed = Number.parseInt(values['max-urls'], 10);
    if (!Number.isInteger(parsed) || parsed <= 0 || parsed > HARD_MAX_URLS) {
      throw new Error(`--max-urls must be an integer between 1 and ${HARD_MAX_URLS}`);
    }
    maxUrls = parsed;
  }

  const baseUrl = getProductionBaseUrls().cn;
  const host = new URL(baseUrl).hostname;
  const env = deps.env ?? process.env;
  const token = (values.token ?? env.BAIDU_PUSH_TOKEN ?? '').trim();

  if (!values['dry-run'] && !token) {
    if (values['require-token']) {
      throw new Error('BAIDU_PUSH_TOKEN is required when --require-token is set');
    }
    console.log('[baidu-push] skipped: BAIDU_PUSH_TOKEN is not configured');
    return 0;
  }

  let selected;
  if (mode === 'diff') {
    if (!values['out-dir'] || !values.before) {
      throw new Error('--diff requires --out-dir <dir> and --before <file>');
    }
    const beforePath = path.resolve(values.before);
    const before = JSON.parse(fs.readFileSync(beforePath, 'utf8'));
    if (!before || typeof before !== 'object' || Array.isArray(before)) {
      throw new Error(`Invalid pre-deploy snapshot: ${beforePath}`);
    }
    const resolvedOut = path.resolve(values['out-dir']);
    const after = await loadSitemap(
      (url) => fs.readFileSync(path.join(resolvedOut, new URL(url).pathname.replace(/^\/+/, '')), 'utf8'),
      baseUrl
    );
    const diff = diffSitemaps(before, after);
    // Baidu push only indexes live pages; omit removed URLs.
    selected = selectBaiduUrls([...diff.added, ...diff.modified], host, {
      maxUrls,
      includeLowValue: Boolean(values['include-low-value'])
    });
  } else {
    if (!values.urls) throw new Error('--submit requires --urls "..."');
    const list = values.urls.split(/[\s,]+/).filter(Boolean);
    if (!list.length) throw new Error('--urls must contain at least one URL');
    const invalid = list.filter((entry) => !isEligibleUrl(entry, host));
    if (invalid.length) {
      throw new Error(`Invalid or out-of-scope URL(s) for ${host}: ${invalid.slice(0, 5).join(', ')}`);
    }
    selected = selectBaiduUrls(list, host, {
      maxUrls,
      includeLowValue: Boolean(values['include-low-value'])
    });
  }

  const result = await postBaiduPush({
    site: baseUrl,
    token,
    urls: selected.urls,
    dryRun: Boolean(values['dry-run']),
    ...deps
  });

  if (selected.filteredOut > 0) {
    console.log(
      `[baidu-push] filtered ${selected.filteredOut} low-value /industry or /combo URL(s) to preserve daily quota`
    );
  }
  if (selected.truncated > 0) {
    console.warn(
      `[baidu-push] truncated ${selected.truncated} URL(s) above limit=${maxUrls} (total=${selected.total})`
    );
  }
  console.log(
    `[baidu-push] variant=cn mode=${mode} status=${result.status} planned=${result.planned} submitted=${result.submitted} remain=${result.remain ?? 'n/a'} filtered=${selected.filteredOut} truncated=${selected.truncated}`
  );
  for (const sample of selected.urls.slice(0, 10)) {
    console.log(`  - ${sample}`);
  }

  if (result.status === 'failed') {
    console.error(`[baidu-push] submit failed for ${host}: ${result.error}`);
    return 1;
  }
  return 0;
}

if (require.main === module) {
  main().then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      console.error(`[baidu-push] ${error.message}`);
      process.exitCode = 1;
    }
  );
}

module.exports = {
  BAIDU_PUSH_ENDPOINT,
  DEFAULT_MAX_URLS,
  HARD_MAX_URLS,
  isLowValueBaiduUrl,
  main,
  postBaiduPush,
  redactToken,
  selectBaiduUrls
};
