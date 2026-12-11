const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const yaml = require('js-yaml');
const {
  BAIDU_PUSH_ENDPOINT,
  isLowValueBaiduUrl,
  main,
  postBaiduPush,
  redactToken,
  selectBaiduUrls
} = require('./submit-baidu');

const ROOT = path.resolve(__dirname, '..');

test('isLowValueBaiduUrl filters programmatic industry and combo subpages while keeping hubs and core pages', () => {
  assert.equal(isLowValueBaiduUrl('https://fastgpt.cn/industry/finance-d007-c047-f007'), true);
  assert.equal(isLowValueBaiduUrl('https://fastgpt.cn/combo/fastgpt-qwen'), true);
  assert.equal(isLowValueBaiduUrl('https://fastgpt.cn/combo'), true);
  assert.equal(isLowValueBaiduUrl('https://fastgpt.cn/industry'), false);
  assert.equal(isLowValueBaiduUrl('https://fastgpt.cn/compare/dify-vs-fastgpt'), false);
  assert.equal(isLowValueBaiduUrl('https://fastgpt.cn/price'), false);
});

test('selectBaiduUrls prioritizes commercial and editorial pages, drops low-value URLs, and caps quota', () => {
  const result = selectBaiduUrls(
    [
      'https://fastgpt.cn/faq/a',
      'https://fastgpt.cn/industry/finance-d001-c001-f001',
      'https://fastgpt.cn/combo/foo',
      'https://fastgpt.cn/guide/rag-deploy',
      'https://fastgpt.cn/compare/dify-vs-fastgpt',
      'https://fastgpt.cn/price',
      'https://fastgpt.io/price',
      'https://fastgpt.cn/price?utm_source=baidu'
    ],
    'fastgpt.cn',
    { maxUrls: 3 }
  );

  assert.equal(result.filteredOut, 2);
  assert.equal(result.total, 4);
  assert.equal(result.truncated, 1);
  assert.deepEqual(result.urls, [
    'https://fastgpt.cn/compare/dify-vs-fastgpt',
    'https://fastgpt.cn/price',
    'https://fastgpt.cn/guide/rag-deploy'
  ]);
});

test('postBaiduPush supports dry-run, missing-token skip, retries 5xx, and redacts token on failure', async () => {
  const requests = [];
  let mode = 'retry';
  const secretToken = 'baidu-secret-token-xyz';
  const fetchImpl = async (url, init) => {
    requests.push({ url, body: init.body });
    if (mode === 'retry') {
      if (requests.length === 1) {
        return new Response('busy', { status: 503 });
      }
      return new Response(JSON.stringify({ remain: 95, success: 2 }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
    return new Response(`invalid token ${secretToken}`, { status: 401 });
  };

  assert.equal(
    (await postBaiduPush({ site: 'https://fastgpt.cn', token: '', urls: ['https://fastgpt.cn/price'], fetchImpl }))
      .status,
    'skipped-no-token'
  );
  assert.equal(
    (
      await postBaiduPush({
        site: 'https://fastgpt.cn',
        token: '',
        urls: ['https://fastgpt.cn/price'],
        dryRun: true,
        fetchImpl
      })
    ).status,
    'dry-run'
  );
  assert.equal(requests.length, 0);

  const ok = await postBaiduPush({
    site: 'https://fastgpt.cn',
    token: secretToken,
    urls: ['https://fastgpt.cn/price', 'https://fastgpt.cn/compare/dify-vs-fastgpt'],
    fetchImpl,
    retries: 2,
    retryDelayMs: 0
  });
  assert.equal(ok.status, 'submitted');
  assert.equal(ok.submitted, 2);
  assert.equal(ok.remain, 95);
  assert.equal(requests.length, 2);
  assert.equal(
    requests[0].url,
    `${BAIDU_PUSH_ENDPOINT}?site=${encodeURIComponent('https://fastgpt.cn')}&token=${secretToken}`
  );
  assert.equal(requests[0].body, 'https://fastgpt.cn/price\nhttps://fastgpt.cn/compare/dify-vs-fastgpt\n');

  mode = 'unauthorized';
  requests.length = 0;
  const failed = await postBaiduPush({
    site: 'https://fastgpt.cn',
    token: secretToken,
    urls: ['https://fastgpt.cn/price'],
    fetchImpl,
    retries: 2,
    retryDelayMs: 0
  });
  assert.equal(failed.status, 'failed');
  assert.equal(failed.httpStatus, 401);
  assert.equal(requests.length, 1);
  assert.ok(!failed.error.includes(secretToken));
  assert.equal(redactToken('http://data.zz.baidu.com/urls?site=a&token=secret123', 'secret123'), 'http://data.zz.baidu.com/urls?site=a&token=<redacted>');
});

test('main skips cleanly without token, filters industry/removed URLs on diff, and rejects io variant', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fastgpt-baidu-'));
  try {
    const snapFile = path.join(tempDir, 'before.json');
    fs.writeFileSync(
      snapFile,
      JSON.stringify({
        'https://fastgpt.cn/': null,
        'https://fastgpt.cn/guide/old': '2026-10-01',
        'https://fastgpt.cn/compare/dify-vs-fastgpt': '2026-10-01'
      })
    );
    const outDir = path.join(tempDir, 'out');
    fs.mkdirSync(outDir);
    fs.writeFileSync(
      path.join(outDir, 'sitemap.xml'),
      [
        '<urlset>',
        '  <url><loc>https://fastgpt.cn/</loc></url>',
        '  <url><loc>https://fastgpt.cn/compare/dify-vs-fastgpt</loc><lastmod>2026-12-11</lastmod></url>',
        '  <url><loc>https://fastgpt.cn/blog/new-post</loc><lastmod>2026-12-11</lastmod></url>',
        '  <url><loc>https://fastgpt.cn/industry/finance-d001-c001-f001</loc><lastmod>2026-12-11</lastmod></url>',
        '  <url><loc>https://fastgpt.cn/combo/foo</loc><lastmod>2026-12-11</lastmod></url>',
        '</urlset>'
      ].join('\n')
    );

    assert.equal(
      await main(['--diff', '--variant', 'cn', '--out-dir', outDir, '--before', snapFile], {
        env: {}
      }),
      0
    );

    const submitted = [];
    const fetchImpl = async (_url, init) => {
      submitted.push(init.body.trim().split('\n'));
      return new Response(JSON.stringify({ remain: 98, success: 2 }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    };

    assert.equal(
      await main(['--diff', '--variant', 'cn', '--out-dir', outDir, '--before', snapFile], {
        env: { BAIDU_PUSH_TOKEN: 'live-token' },
        fetchImpl,
        retryDelayMs: 0
      }),
      0
    );
    // Removed /guide/old and low-value /industry/* /combo/* must not be submitted
    assert.deepEqual(submitted, [
      ['https://fastgpt.cn/compare/dify-vs-fastgpt', 'https://fastgpt.cn/blog/new-post']
    ]);

    await assert.rejects(
      main(['--submit', '--variant', 'io', '--urls', 'https://fastgpt.io/price'], {
        env: { BAIDU_PUSH_TOKEN: 'live-token' }
      }),
      /only supports --variant cn/
    );
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('production workflows wait for CN rollout before search push and wire verification env vars', () => {
  const cnWorkflow = yaml.load(
    fs.readFileSync(path.join(ROOT, '.github/workflows/fastgpt-home-image.yml'), 'utf8')
  );
  const cnJob = cnWorkflow.jobs['build-fastgpt-landingpage-images'];
  assert.ok(cnJob.env.NEXT_PUBLIC_GOOGLE_VERIFICATION_ID);
  assert.ok(cnJob.env.NEXT_PUBLIC_BING_VERIFICATION);
  assert.ok(cnJob.env.NEXT_PUBLIC_BAIDU_KEY);

  const rolloutIdx = cnJob.steps.findIndex((s) => s.id === 'cn_rollout');
  const indexNowIdx = cnJob.steps.findIndex((s) => s.name === 'Submit changed CN URLs to IndexNow');
  const baiduIdx = cnJob.steps.findIndex((s) => s.name === 'Submit changed CN URLs to Baidu');
  assert.ok(rolloutIdx >= 0, 'Missing cn_rollout wait step');
  assert.ok(indexNowIdx > rolloutIdx, 'IndexNow must run after cn_rollout');
  assert.ok(baiduIdx > rolloutIdx, 'Baidu push must run after cn_rollout');
  assert.equal(cnJob.steps[rolloutIdx]['continue-on-error'], true);
  assert.match(cnJob.steps[rolloutIdx].run, /kubectl rollout status deployment\/fastgpt-home/);
  assert.equal(cnJob.steps[indexNowIdx].if, "steps.cn_rollout.outcome == 'success'");
  assert.equal(cnJob.steps[baiduIdx].if, "steps.cn_rollout.outcome == 'success'");
  assert.equal(cnJob.steps[baiduIdx]['continue-on-error'], true);

  const ioWorkflow = yaml.load(
    fs.readFileSync(path.join(ROOT, '.github/workflows/international-worker-release.yml'), 'utf8')
  );
  const ioJob = ioWorkflow.jobs.deploy;
  assert.ok(ioJob.env.NEXT_PUBLIC_BING_VERIFICATION);
  assert.ok(ioJob.env.NEXT_PUBLIC_GOOGLE_VERIFICATION_ID);
});
