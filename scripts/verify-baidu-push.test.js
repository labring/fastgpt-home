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
  parseMaxUrls,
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

test('parseMaxUrls accepts positive integers within 1..2000 and rejects malformed values', () => {
  assert.equal(parseMaxUrls(undefined), 100);
  assert.equal(parseMaxUrls('1'), 1);
  assert.equal(parseMaxUrls('2000'), 2000);
  for (const invalid of ['', '0', '-5', '1.5', '100junk', '2001', 'NaN', '1e2']) {
    assert.throws(() => parseMaxUrls(invalid), /--max-urls/, `Expected rejection for ${invalid}`);
  }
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

test('postBaiduPush verifies strict JSON acceptance, distinguishes partial acceptance, retries 5xx, and redacts token', async () => {
  const secretToken = 'baidu-secret-token-xyz';
  const urls = ['https://fastgpt.cn/price', 'https://fastgpt.cn/compare/dify-vs-fastgpt'];

  // 1. Retries 503 and succeeds only when all requested URLs are accepted
  const requests = [];
  const ok = await postBaiduPush({
    site: 'https://fastgpt.cn',
    token: secretToken,
    urls,
    fetchImpl: async (url, init) => {
      requests.push({ url, body: init.body });
      if (requests.length === 1) return new Response('busy', { status: 503 });
      return new Response(JSON.stringify({ remain: 95, success: 2 }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    },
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
  assert.equal(requests[0].body, `${urls.join('\n')}\n`);

  // 2. Non-JSON, empty object, missing/invalid success, 2xx error field, and success=0 must fail
  const invalidBodies = [
    '<html>proxy error</html>',
    '{}',
    JSON.stringify({ remain: 100 }),
    JSON.stringify({ error: 401, message: `bad token ${secretToken}` }),
    JSON.stringify({ success: -1 }),
    JSON.stringify({ success: 1.5 }),
    JSON.stringify({ success: '2' }),
    JSON.stringify({ success: 3 }),
    JSON.stringify({ success: 0, remain: 0 }),
    JSON.stringify({ success: 2, not_valid: 'malformed' })
  ];
  for (const body of invalidBodies) {
    const res = await postBaiduPush({
      site: 'https://fastgpt.cn',
      token: secretToken,
      urls,
      fetchImpl: async () => new Response(body, { status: 200 }),
      retries: 0,
      retryDelayMs: 0
    });
    assert.equal(res.status, 'failed', `Expected failed for body: ${body}`);
    assert.equal(res.submitted, 0, `Expected submitted=0 for body: ${body}`);
    assert.ok(!res.error.includes(secretToken));
  }

  // 3. Partial acceptance preserves accepted count and reports status=partial
  const partial = await postBaiduPush({
    site: 'https://fastgpt.cn',
    token: secretToken,
    urls,
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          remain: 94,
          success: 1,
          not_valid: ['https://fastgpt.cn/compare/dify-vs-fastgpt']
        }),
        { status: 200 }
      ),
    retries: 0,
    retryDelayMs: 0
  });
  assert.equal(partial.status, 'partial');
  assert.equal(partial.submitted, 1);
  assert.equal(partial.notValid, 1);
  assert.equal(partial.remain, 94);

  // 4. HTTP 401 stops without retry and redacts token
  let unauthorizedCalls = 0;
  const failed = await postBaiduPush({
    site: 'https://fastgpt.cn',
    token: secretToken,
    urls: [urls[0]],
    fetchImpl: async () => {
      unauthorizedCalls += 1;
      return new Response(`invalid token ${secretToken}`, { status: 401 });
    },
    retries: 2,
    retryDelayMs: 0
  });
  assert.equal(failed.status, 'failed');
  assert.equal(failed.httpStatus, 401);
  assert.equal(unauthorizedCalls, 1);
  assert.ok(!failed.error.includes(secretToken));
  assert.equal(
    redactToken('http://data.zz.baidu.com/urls?site=a&token=secret123', 'secret123'),
    'http://data.zz.baidu.com/urls?site=a&token=<redacted>'
  );
});

test('main handles diff, manual --submit, dry-run, token skip, partial exit code 1, and strict CLI flags', async () => {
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

    // Malformed --max-urls fails before any network call
    let called = 0;
    const countFetch = async () => {
      called += 1;
      return new Response('{}', { status: 200 });
    };
    await assert.rejects(
      main(['--diff', '--out-dir', outDir, '--before', snapFile, '--max-urls', '1.5'], {
        env: { BAIDU_PUSH_TOKEN: 'live-token' },
        fetchImpl: countFetch
      }),
      /--max-urls/
    );
    await assert.rejects(
      main(['--diff', '--out-dir', outDir, '--before', snapFile, '--max-urls', '100junk'], {
        env: { BAIDU_PUSH_TOKEN: 'live-token' },
        fetchImpl: countFetch
      }),
      /--max-urls/
    );
    assert.equal(called, 0);

    // Removed flags are rejected by strict parseArgs
    for (const removedFlag of [
      ['--diff', '--variant', 'cn', '--out-dir', outDir, '--before', snapFile],
      ['--diff', '--token', 'abc', '--out-dir', outDir, '--before', snapFile],
      ['--diff', '--require-token', '--out-dir', outDir, '--before', snapFile],
      ['--diff', '--include-low-value', '--out-dir', outDir, '--before', snapFile]
    ]) {
      await assert.rejects(main(removedFlag, { env: {} }), /Unknown option/);
    }

    // Skips cleanly when token is unset; dry-run works without token and makes no network call
    assert.equal(
      await main(['--diff', '--out-dir', outDir, '--before', snapFile], { env: {}, fetchImpl: countFetch }),
      0
    );
    assert.equal(
      await main(['--diff', '--out-dir', outDir, '--before', snapFile, '--dry-run'], {
        env: {},
        fetchImpl: countFetch
      }),
      0
    );
    assert.equal(called, 0);

    // Diff submits only added + modified non-low-value URLs
    const submitted = [];
    assert.equal(
      await main(['--diff', '--out-dir', outDir, '--before', snapFile], {
        env: { BAIDU_PUSH_TOKEN: 'live-token' },
        fetchImpl: async (_url, init) => {
          submitted.push(init.body.trim().split('\n'));
          return new Response(JSON.stringify({ remain: 98, success: 2 }), { status: 200 });
        },
        retryDelayMs: 0
      }),
      0
    );
    assert.deepEqual(submitted, [
      ['https://fastgpt.cn/compare/dify-vs-fastgpt', 'https://fastgpt.cn/blog/new-post']
    ]);

    // Partial acceptance exits with code 1
    assert.equal(
      await main(['--diff', '--out-dir', outDir, '--before', snapFile], {
        env: { BAIDU_PUSH_TOKEN: 'live-token' },
        fetchImpl: async () =>
          new Response(JSON.stringify({ remain: 1, success: 1 }), { status: 200 }),
        retryDelayMs: 0
      }),
      1
    );

    // Manual --submit --urls works for smoke tests & backfill, and rejects out-of-scope hosts
    const manualSubmitted = [];
    assert.equal(
      await main(['--submit', '--urls', 'https://fastgpt.cn/price'], {
        env: { BAIDU_PUSH_TOKEN: 'live-token' },
        fetchImpl: async (_url, init) => {
          manualSubmitted.push(init.body.trim().split('\n'));
          return new Response(JSON.stringify({ remain: 97, success: 1 }), { status: 200 });
        },
        retryDelayMs: 0
      }),
      0
    );
    assert.deepEqual(manualSubmitted, [['https://fastgpt.cn/price']]);

    await assert.rejects(
      main(['--submit', '--urls', 'https://fastgpt.io/price'], {
        env: { BAIDU_PUSH_TOKEN: 'live-token' }
      }),
      /Invalid or out-of-scope/
    );
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('production workflows wire verification variables and snapshot before CN deployment', () => {
  const cnWorkflow = yaml.load(
    fs.readFileSync(path.join(ROOT, '.github/workflows/fastgpt-home-image.yml'), 'utf8')
  );
  const cnJob = cnWorkflow.jobs['build-fastgpt-landingpage-images'];
  assert.ok(cnJob.env.NEXT_PUBLIC_GOOGLE_VERIFICATION_ID);
  assert.ok(cnJob.env.NEXT_PUBLIC_BING_VERIFICATION);
  assert.ok(cnJob.env.NEXT_PUBLIC_BAIDU_KEY);

  const snapshot = cnJob.steps.findIndex((s) => s.run?.includes('--snapshot'));
  const deploy = cnJob.steps.findIndex((s) => s.id === 'cn_deploy');
  assert.ok(snapshot >= 0 && snapshot < deploy);
  assert.equal(cnJob.steps[snapshot]['continue-on-error'], true);
  assert.equal(cnJob.steps[deploy].env.BAIDU_PUSH_TOKEN, '${{ secrets.BAIDU_PUSH_TOKEN }}');
  assert.equal(cnJob.steps.filter((s) => s.run?.includes('notify-cn-search.js')).length, 1);
  assert.ok(!cnJob.steps.some((s) => /submit-(indexnow|baidu)\.js .*--diff/.test(s.run)));

  const ioWorkflow = yaml.load(
    fs.readFileSync(path.join(ROOT, '.github/workflows/international-worker-release.yml'), 'utf8')
  );
  const ioJob = ioWorkflow.jobs.deploy;
  assert.ok(ioJob.env.NEXT_PUBLIC_BING_VERIFICATION);
  assert.ok(ioJob.env.NEXT_PUBLIC_GOOGLE_VERIFICATION_ID);
});

test('China Site search checks the exact rollout and submits the original changes once', async (t) => {
  const { notify } = require('./notify-cn-search');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cn-search-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const before = path.join(dir, 'before.json');
  const original = 'https://fastgpt.cn/price';
  const added = 'https://fastgpt.cn/blog/new';
  const removed = 'https://fastgpt.cn/blog/old';
  fs.writeFileSync(before, JSON.stringify({ [original]: null, [removed]: null }));
  fs.writeFileSync(
    path.join(dir, 'sitemap.xml'),
    `<urlset><url><loc>${original}</loc></url><url><loc>${added}</loc></url></urlset>`
  );

  const image = 'registry/home@sha256:' + 'a'.repeat(64);
  const ready = {
    metadata: { uid: 'home', generation: 2 },
    spec: { replicas: 2, template: { spec: { containers: [{ name: 'fastgpt-home', image }] } } },
    status: { observedGeneration: 2, replicas: 2, updatedReplicas: 2, availableReplicas: 2 }
  };
  const pending = { ...ready, status: { ...ready.status, replicas: 3 } };
  const stale = { ...ready, status: { ...ready.status, observedGeneration: 1 } };
  const replaced = {
    ...ready,
    metadata: { uid: 'home', generation: 3 },
    status: { ...ready.status, observedGeneration: 3 }
  };
  const failed = {
    ...pending,
    status: {
      ...pending.status,
      conditions: [{ type: 'Progressing', status: 'False', reason: 'ProgressDeadlineExceeded' }]
    }
  };
  async function run(states, { readMs = 0, lost, httpStatus = 202, ...inputs } = {}) {
    const posts = [];
    const lines = [];
    const reads = [];
    let elapsed = 0;
    await notify({
      before,
      outDir: dir,
      image,
      target: 'home:2',
      token: 'fake',
      read: () => {
        const value = states[Math.min(reads.length, states.length - 1)];
        reads.push(elapsed);
        elapsed += readMs;
        if (value instanceof Error) throw value;
        return value;
      },
      now: () => elapsed,
      sleep: (ms) => {
        elapsed += ms;
      },
      report: (message) => lines.push(message),
      fetchImpl: async (url, init) => {
        assert.equal(init.method, 'POST');
        assert.equal(init.redirect, 'error');
        assert.ok(init.body instanceof ReadableStream);
        const body = await new Response(init.body).text();
        const baidu = url.startsWith(BAIDU_PUSH_ENDPOINT);
        posts.push(
          baidu ? ['Baidu', ...body.trim().split('\n')] : ['IndexNow', ...JSON.parse(body).urlList]
        );
        if (lost) throw new Error('response lost');
        return baidu ? Response.json({ success: 1 }) : new Response(null, { status: httpStatus });
      },
      ...inputs
    });
    return { posts, summary: lines.join('\n'), elapsed, reads };
  }

  const expected = [
    ['IndexNow', added, removed],
    ['Baidu', added]
  ];
  assert.deepEqual((await run([ready])).posts, expected);
  const delayed = await run([stale, ...Array(21).fill(pending), ready]);
  assert.equal(delayed.elapsed, 330_000);
  assert.deepEqual(delayed.posts, expected);
  assert.match(delayed.summary, /pending.*ready/s);
  assert.match(delayed.summary, /IndexNow.*submitted.*Baidu.*submitted/s);

  const unavailable = new Error('kubectl get timed out');
  assert.deepEqual((await run([pending, unavailable, ready])).posts, expected);
  const stopped = await run([unavailable, unavailable, ready]);
  assert.deepEqual(stopped.posts, []);
  assert.deepEqual(stopped.reads, [0, 15_000]);
  assert.match(stopped.summary, /deployment check failed/);
  assert.deepEqual((await run([ready, unavailable, ready])).posts, expected.slice(0, 1));

  const timeout = await run([pending]);
  assert.equal(timeout.elapsed, 600_000);
  assert.equal(timeout.reads.at(-1), 585_000);
  assert.match(timeout.summary, /Rollout: timeout/);
  assert.deepEqual(timeout.posts, []);
  // The final read starts before the deadline but returns ready after it.
  const late = await run([...Array(20).fill(pending), ready], { readMs: 14_500 });
  assert.equal(late.reads.at(-1), 590_000);
  assert.match(late.summary, /Rollout: timeout/);
  assert.deepEqual(late.posts, []);

  const zero = {
    ...ready,
    spec: { ...ready.spec, replicas: 0 },
    status: { observedGeneration: 2, updatedReplicas: 0, replicas: 0, availableReplicas: 0 }
  };
  for (const [states, reason, overrides] of [
    [[{ ...ready, metadata: { uid: 'other', generation: 2 } }], /superseded/],
    [
      [{ ...ready, metadata: { ...ready.metadata, deletionTimestamp: '2026-12-18T00:00:00Z' } }],
      /deleting/
    ],
    [[{ ...ready, status: { ...ready.status, updatedReplicas: 1 } }], /timeout/],
    [[{ ...ready, status: { ...ready.status, availableReplicas: 1 } }], /timeout/],
    [[zero], /timeout/],
    [[ready], /target unavailable/, { target: '' }],
    [[null], /check failed/],
    [[pending, failed, ready], /failed/],
    [[pending, replaced, ready], /superseded/],
    [[ready], /superseded/, { image: 'different' }],
    [[ready], /snapshot/, { before: path.join(dir, 'missing') }]
  ]) {
    const result = await run(states, overrides);
    assert.deepEqual(result.posts, []);
    assert.match(result.summary, reason);
    assert.match(result.summary, /IndexNow.*skipped.*Baidu.*skipped/s);
  }
  const changing = await run([ready, replaced]);
  assert.deepEqual(changing.posts, expected.slice(0, 1));
  assert.match(changing.summary, /Baidu.*skipped.*superseded/s);
  const rejected = await run([ready], { httpStatus: 503 });
  assert.deepEqual(rejected.posts, expected);
  assert.match(rejected.summary, /IndexNow.*failed.*Baidu.*submitted/s);
  const lost = await run([ready], { lost: true });
  assert.deepEqual(lost.posts, expected);
  assert.match(lost.summary, /IndexNow: failed.*Baidu: failed/s);
  assert.deepEqual((await run([ready], { token: '' })).posts, expected.slice(0, 1));

  for (const invalid of ['{}', '{"error":"not a sitemap"}', 'null', '[]', '{']) {
    fs.writeFileSync(before, invalid);
    assert.deepEqual((await run([ready])).posts, []);
  }
  fs.writeFileSync(before, JSON.stringify({ [original]: null }));
  fs.writeFileSync(path.join(dir, 'sitemap.xml'), '<urlset/>');
  assert.deepEqual((await run([ready])).posts, []);
});
