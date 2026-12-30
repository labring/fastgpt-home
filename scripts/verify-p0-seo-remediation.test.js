const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { spawn, spawnSync } = require('node:child_process');
const {
  buildLegacyFaqMaps,
  buildRedirects,
  deriveLegacyFiveWordFaqAliases,
  parseNginxRedirectMap,
  parseWorkerRedirectMap,
  writeCloudflareWorker,
  writeNginxRedirectMap
} = require('./lib/redirects');
const { verifyContainerPublication } = require('./verify-url-alias-blackbox');

const ROOT = path.resolve(__dirname, '..');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = http.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

function httpGet(port, reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: reqPath, method: 'GET' }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () =>
        resolve({
          status: res.statusCode,
          location: res.headers.location,
          body: Buffer.concat(chunks).toString('utf8')
        })
      );
    });
    req.once('error', reject);
    req.end();
  });
}

test('deriveLegacyFiveWordFaqAliases enforces uniqueness, stem prefixing, and authority precedence', () => {
  const derived = deriveLegacyFiveWordFaqAliases([
    {
      slug: 'how-knowledge-bases-help-new-employees-get-up-to-speed-quickly',
      question: 'How knowledge bases help new employees get up to speed quickly?'
    },
    {
      slug: 'can-ai-analyze-competitors-marketing-strategies',
      question: "Can AI analyze competitors' marketing strategies?"
    },
    {
      slug: 'how-to-make-knowledge-q-a-more-interesting-with-ai',
      question: 'How to make knowledge Q&A more interesting with AI?'
    },
    {
      slug: 'what-is-rlhf-reinforcement-learning-from-human-feedback-training',
      question: 'What is RLHF (Reinforcement Learning from Human Feedback) training?'
    },
    {
      slug: 'how-to-isolate-development-testing-and-production-environments-for-ai-agents',
      question: 'How to isolate development, testing, and production environments for AI agents?'
    },
    {
      slug: 'how-ai-reduces-doctors-paperwork',
      question: "How AI reduces doctors' paperwork?"
    },
    // Colliding 5-word prefixes must both be excluded.
    {
      slug: 'how-teams-adopt-ai-workflows-for-support',
      question: 'How teams adopt AI workflows for support?'
    },
    {
      slug: 'how-teams-adopt-ai-workflows-for-sales',
      question: 'How teams adopt AI workflows for sales?'
    },
    // Drifted question wording or partial-word boundary must be excluded.
    {
      slug: 'what-is-the-biggest-difference',
      question: 'What is the main difference between AI platforms and legacy tools?'
    },
    {
      slug: 'how-to-use-ai-forecasting-in-retail',
      question: 'How to use AI for forecasting in retail?'
    }
  ]);

  assert.equal(
    derived.get('how-knowledge-bases-help-new'),
    'how-knowledge-bases-help-new-employees-get-up-to-speed-quickly'
  );
  assert.equal(
    derived.get("can-ai-analyze-competitors'-marketing"),
    'can-ai-analyze-competitors-marketing-strategies'
  );
  assert.equal(
    derived.get('how-to-make-knowledge-q&a'),
    'how-to-make-knowledge-q-a-more-interesting-with-ai'
  );
  assert.equal(
    derived.get('what-is-rlhf-(reinforcement-learning'),
    'what-is-rlhf-reinforcement-learning-from-human-feedback-training'
  );
  assert.equal(
    derived.get('how-to-isolate-development,-testing,'),
    'how-to-isolate-development-testing-and-production-environments-for-ai-agents'
  );
  assert.equal(
    derived.get("how-ai-reduces-doctors'-paperwork"),
    'how-ai-reduces-doctors-paperwork'
  );
  assert.equal(derived.has('how-teams-adopt-ai-workflows'), false);
  assert.equal(derived.has('what-is-the-main-difference'), false);
  assert.equal(derived.has('how-to-use-ai-for'), false);

  const { cnFaqMap, enFaqMap } = buildLegacyFaqMaps(ROOT);
  for (const [legacyKey, targetSlug] of [
    ['how-knowledge-bases-help-new', 'how-knowledge-bases-help-new-employees-get-up-to-speed-quickly'],
    ['can-ai-transform-customer-suggestions', 'can-ai-transform-customer-suggestions-into-r-d-tasks'],
    ['is-zero-shot-learning-highly-dependent', 'is-zero-shot-learning-highly-dependent-on-large-models'],
    ["can-ai-analyze-competitors'-marketing", 'can-ai-analyze-competitors-marketing-strategies'],
    ["how-ai-improves-teachers'-teaching", 'how-ai-improves-teachers-teaching-experience'],
    ['how-to-make-knowledge-q&a', 'how-to-make-knowledge-q-a-more-interesting-with-ai'],
    ["what-problems-can-the-company's", 'what-problems-can-the-company-s-internal-knowledge-base-solve'],
    ['what-is-rlhf-(reinforcement-learning', 'what-is-rlhf-reinforcement-learning-from-human-feedback-training'],
    [
      'how-to-isolate-development,-testing,',
      'how-to-isolate-development-testing-and-production-environments-for-ai-agents'
    ]
  ]) {
    assert.equal(cnFaqMap.get(legacyKey), `https://fastgpt.cn/faq/${targetSlug}`, `cnFaqMap ${legacyKey}`);
    assert.equal(enFaqMap.get(legacyKey), `https://fastgpt.io/faq/${targetSlug}`, `enFaqMap ${legacyKey}`);
  }
  for (const driftedKey of [
    'what-is-the-main-difference',
    'what-is-the-main-challenge',
    'can-ai-discover-potential-popular',
    'can-ai-select-the-highly',
    'can-ai-recommend-recommended-practices',
    'how-to-well-adapt-ai'
  ]) {
    assert.equal(cnFaqMap.has(driftedKey), false, `drifted cnFaqMap ${driftedKey}`);
    assert.equal(enFaqMap.has(driftedKey), false, `drifted enFaqMap ${driftedKey}`);
  }
  // Colliding prefixes with explicit url-alias-authority.json records keep their authoritative target.
  assert.equal(
    enFaqMap.get('how-to-make-ai-write'),
    'https://fastgpt.io/faq/how-to-make-ai-write-attractive-titles'
  );
  assert.equal(
    cnFaqMap.get('how-to-make-ai-write'),
    'https://fastgpt.cn/faq/how-to-make-ai-write-attractive-titles'
  );
});

test('Cloudflare Worker enforces .io/zh* 301s, /wiki 301, and legacy uppercase/prefixed FAQ 301s', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fastgpt-p0-worker-'));
  try {
    const { ioRedirects } = buildRedirects(ROOT);
    const legacyFaqMaps = buildLegacyFaqMaps(ROOT);
    writeCloudflareWorker(tempDir, ioRedirects, false, {}, legacyFaqMaps);
    const workerSource = fs.readFileSync(path.join(tempDir, '_worker.js'), 'utf8');
    // Verify parseWorkerRedirectMap stays strictly scoped to redirects despite legacy FAQ Maps.
    const parsedRedirects = parseWorkerRedirectMap(workerSource);
    assert.equal(parsedRedirects.size, ioRedirects.size);
    for (const [source, target] of ioRedirects) {
      assert.equal(parsedRedirects.get(source), target);
    }
    const context = { Headers, Map, Request, Response, URL };
    vm.runInNewContext(workerSource.replace('export default', 'globalThis.worker ='), context);

    const mockEnv = {
      ASSETS: {
        async fetch(request) {
          const url = new URL(request.url);
          if (
            url.pathname === '/faq/how-to-check-the-number' ||
            url.pathname === '/faq/why-is-few-shot-learning-useful' ||
            url.pathname === '/faq/what-does-knowledge-distillation-mean' ||
            url.pathname === '/faq/can-transformers-process-images' ||
            url.pathname === '/zh-hant/contact' ||
            url.pathname === '/price'
          ) {
            return new Response(`OK:${url.pathname}`, { status: 200 });
          }
          return new Response('Not Found', { status: 404 });
        }
      }
    };

    const redirectCases = [
      ['/zh', 'https://fastgpt.cn/'],
      ['/zh/', 'https://fastgpt.cn/'],
      ['/zh-CN', 'https://fastgpt.cn/'],
      ['/zh-CN/?utm_source=test', 'https://fastgpt.cn/?utm_source=test'],
      ['/zh-hans', 'https://fastgpt.cn/'],
      ['/zh-Hans/', 'https://fastgpt.cn/'],
      ['/zh-HANS/?utm_source=test', 'https://fastgpt.cn/?utm_source=test'],
      ['/zh-sg', 'https://fastgpt.cn/'],
      ['/zh-SG/?utm_source=test', 'https://fastgpt.cn/?utm_source=test'],
      ['/zh/faq', 'https://fastgpt.cn/faq'],
      ['/zh-CN/faq/', 'https://fastgpt.cn/faq'],
      ['/zh-hans/faq?utm_source=test', 'https://fastgpt.cn/faq?utm_source=test'],
      ['/zh-SG/faq/', 'https://fastgpt.cn/faq'],
      ['/zh/price?utm_source=test', 'https://fastgpt.cn/price?utm_source=test'],
      ['/zh-hans/price?utm_source=test', 'https://fastgpt.cn/price?utm_source=test'],
      ['/zh-Hans/price?utm_source=test', 'https://fastgpt.cn/price?utm_source=test'],
      ['/zh-sg/price?utm_source=test', 'https://fastgpt.cn/price?utm_source=test'],
      ['/zh/customers?utm_source=test', 'https://fastgpt.cn/customers?utm_source=test'],
      [
        '/zh/faq/category/deployment-and-security',
        'https://fastgpt.cn/faq/category/deployment-and-security'
      ],
      [
        '/zh-hans/faq/How-to-quickly-create-a?from=legacy',
        'https://fastgpt.cn/faq/how-to-quickly-create-a-demo-prototype-using-ai?from=legacy'
      ],
      ['/zh-sg/faq/Non-Existent-Legacy-Slug', 'https://fastgpt.cn/faq'],
      ['/wiki', 'https://fastgpt.cn/wiki'],
      ['/wiki/', 'https://fastgpt.cn/wiki'],
      ['/en', 'https://fastgpt.io/'],
      ['/EN/?utm_source=test', 'https://fastgpt.io/?utm_source=test'],
      ['/en/price?utm_source=test', 'https://fastgpt.io/price?utm_source=test'],
      ['/en/price/?utm_source=test', 'https://fastgpt.io/price?utm_source=test'],
      [
        '/en/faq/How-can-AI-Agents-ensure',
        'https://fastgpt.io/faq/how-can-ai-agents-ensure-the-immutability-of-log-audits'
      ],
      [
        '/en/faq/How-to-make-AI-write',
        'https://fastgpt.io/faq/how-to-make-ai-write-attractive-titles'
      ],
      [
        '/en/faq/How-AI-Helps-Reduce-Transportation',
        'https://fastgpt.io/faq/how-ai-helps-reduce-transportation'
      ],
      [
        '/ja/faq/What-does-AI-inference-speed',
        'https://fastgpt.io/faq/what-does-ai-inference-speed'
      ],
      ['/ja/faq/Non-Existent-Legacy-Slug', 'https://fastgpt.io/faq'],
      [
        '/faq/What-does-AI-inference-speed',
        'https://fastgpt.io/faq/what-does-ai-inference-speed'
      ],
      [
        '/zh/faq/How-to-quickly-create-a?from=legacy',
        'https://fastgpt.cn/faq/how-to-quickly-create-a-demo-prototype-using-ai?from=legacy'
      ],
      [
        '/faq/Why-is-few-shot-learning-useful%3F',
        'https://fastgpt.io/faq/why-is-few-shot-learning-useful'
      ],
      [
        '/faq/Why-is-few-shot-learning-useful%3F?utm_source=test',
        'https://fastgpt.io/faq/why-is-few-shot-learning-useful?utm_source=test'
      ],
      [
        '/faq/Why-is-few-shot-learning-useful%3f/',
        'https://fastgpt.io/faq/why-is-few-shot-learning-useful'
      ],
      ['/zh/faq/What-does-LLM-mean%3F', 'https://fastgpt.cn/faq/what-does-llm-mean'],
      [
        '/zh/faq/What-does-LLM-mean%3F?utm_source=test',
        'https://fastgpt.cn/faq/what-does-llm-mean?utm_source=test'
      ],
      [
        '/zh-hans/faq/What-does-LLM-mean%3f/?utm_source=test',
        'https://fastgpt.cn/faq/what-does-llm-mean?utm_source=test'
      ],
      [
        '/en/faq/Can-Transformers-process-images%3F',
        'https://fastgpt.io/faq/can-transformers-process-images'
      ],
      [
        '/en/faq/Can-Transformers-process-images%3f?utm_source=test',
        'https://fastgpt.io/faq/can-transformers-process-images?utm_source=test'
      ],
      [
        '/ja/faq/What-does-knowledge-distillation-mean%3F',
        'https://fastgpt.io/faq/what-does-knowledge-distillation-mean'
      ],
      [
        '/ja/faq/What-does-knowledge-distillation-mean%3f?utm_source=test',
        'https://fastgpt.io/faq/what-does-knowledge-distillation-mean?utm_source=test'
      ],
      [
        '/faq/what-does-knowledge-distillation-mean%3F',
        'https://fastgpt.io/faq/what-does-knowledge-distillation-mean'
      ],
      [
        '/faq/what-does-knowledge-distillation-mean%3f',
        'https://fastgpt.io/faq/what-does-knowledge-distillation-mean'
      ],
      [
        '/faq/what-does-knowledge-distillation-mean%3F/?utm_source=test',
        'https://fastgpt.io/faq/what-does-knowledge-distillation-mean?utm_source=test'
      ],
      [
        '/faq/what-does-knowledge-distillation-mean%3F%3F',
        'https://fastgpt.io/faq/what-does-knowledge-distillation-mean'
      ],
      ['/en/faq/Non-Existent-Legacy-Slug', 'https://fastgpt.io/faq'],
      ['/en/faq/Non-Existent-Legacy-Slug%3F', 'https://fastgpt.io/faq'],
      ['/ja/faq/Non-Existent-Legacy-Slug%3F', 'https://fastgpt.io/faq'],
      ['/zh/faq/Non-Existent-Legacy-Slug', 'https://fastgpt.cn/faq'],
      ['/zh/faq/Non-Existent-Legacy-Slug%3F', 'https://fastgpt.cn/faq'],
      ['/zh-hans/faq/Non-Existent-Legacy-Slug%3f', 'https://fastgpt.cn/faq'],
      ['/faq/Non-Existent-Upper-Slug%3F', 'https://fastgpt.io/faq'],
      [
        '/faq/How-knowledge-bases-help-new?utm_source=test',
        'https://fastgpt.io/faq/how-knowledge-bases-help-new-employees-get-up-to-speed-quickly?utm_source=test'
      ],
      [
        '/zh/faq/Can-AI-transform-customer-suggestions?utm_source=test',
        'https://fastgpt.cn/faq/can-ai-transform-customer-suggestions-into-r-d-tasks?utm_source=test'
      ],
      [
        '/en/faq/Is-zero-shot-learning-highly-dependent?utm_source=test',
        'https://fastgpt.io/faq/is-zero-shot-learning-highly-dependent-on-large-models?utm_source=test'
      ],
      [
        "/faq/Can-AI-analyze-competitors'-marketing?utm_source=test",
        'https://fastgpt.io/faq/can-ai-analyze-competitors-marketing-strategies?utm_source=test'
      ],
      [
        '/faq/Can-AI-analyze-competitors%27-marketing?utm_source=test',
        'https://fastgpt.io/faq/can-ai-analyze-competitors-marketing-strategies?utm_source=test'
      ],
      [
        "/ja/faq/How-AI-Improves-Teachers'-Teaching?utm_source=test",
        'https://fastgpt.io/faq/how-ai-improves-teachers-teaching-experience?utm_source=test'
      ],
      [
        '/ja/faq/How-AI-Improves-Teachers%27-Teaching?utm_source=test',
        'https://fastgpt.io/faq/how-ai-improves-teachers-teaching-experience?utm_source=test'
      ],
      [
        '/zh/faq/How-to-make-knowledge-Q%26A?utm_source=test',
        'https://fastgpt.cn/faq/how-to-make-knowledge-q-a-more-interesting-with-ai?utm_source=test'
      ],
      [
        '/zh/faq/How-to-make-knowledge-Q%26A%3F?utm_source=test',
        'https://fastgpt.cn/faq/how-to-make-knowledge-q-a-more-interesting-with-ai?utm_source=test'
      ],
      [
        '/en/faq/How-to-make-knowledge-Q%26A?utm_source=test',
        'https://fastgpt.io/faq/how-to-make-knowledge-q-a-more-interesting-with-ai?utm_source=test'
      ],
      [
        "/en/faq/What-problems-can-the-company's?utm_source=test",
        'https://fastgpt.io/faq/what-problems-can-the-company-s-internal-knowledge-base-solve?utm_source=test'
      ],
      [
        '/en/faq/What-problems-can-the-company%27s?utm_source=test',
        'https://fastgpt.io/faq/what-problems-can-the-company-s-internal-knowledge-base-solve?utm_source=test'
      ],
      [
        '/en/faq/What-problems-can-the-company%27s-internal-knowledge-base-solve?utm_source=test',
        'https://fastgpt.io/faq/what-problems-can-the-company-s-internal-knowledge-base-solve?utm_source=test'
      ],
      [
        '/faq/What-is-RLHF-(Reinforcement-Learning?utm_source=test',
        'https://fastgpt.io/faq/what-is-rlhf-reinforcement-learning-from-human-feedback-training?utm_source=test'
      ],
      [
        '/faq/What-is-RLHF-%28Reinforcement-Learning?utm_source=test',
        'https://fastgpt.io/faq/what-is-rlhf-reinforcement-learning-from-human-feedback-training?utm_source=test'
      ],
      [
        '/faq/How-to-isolate-development,-testing,?utm_source=test',
        'https://fastgpt.io/faq/how-to-isolate-development-testing-and-production-environments-for-ai-agents?utm_source=test'
      ],
      [
        '/faq/How-to-isolate-development%2C-testing%2C?utm_source=test',
        'https://fastgpt.io/faq/how-to-isolate-development-testing-and-production-environments-for-ai-agents?utm_source=test'
      ],
      ['/faq/What-is-the-main-difference', 'https://fastgpt.io/faq'],
      ['/en/faq/How-to-%ZZ', 'https://fastgpt.io/faq'],
      ['/zh/faq/How-to-%ZZ', 'https://fastgpt.cn/faq']
    ];

    for (const [reqPath, expectedLocation] of redirectCases) {
      const res = await context.worker.fetch(new Request(`https://fastgpt.io${reqPath}`), mockEnv);
      assert.equal(res.status, 301, `Expected 301 for ${reqPath}`);
      assert.equal(res.headers.get('location'), expectedLocation, `Location mismatch for ${reqPath}`);
    }

    // Unpublished /zh*, /en*, reserved, nested-locale, static-asset, and malformed paths must return 404 locally.
    for (const unpublishedPrefixedPath of [
      '/zh//evil.com/path',
      '/zh/definitely-unpublished-route',
      '/zh-hans/definitely-unpublished-route',
      '/zh-sg//evil.com/path',
      '/en//evil.com/path',
      '/en/definitely-unpublished-route',
      '/en/wiki',
      '/en/PRICE',
      '/en/index',
      '/en/404',
      '/en/_not-found',
      '/en/en/price',
      '/en/zh/price',
      '/en/zh-hant/contact',
      '/en/logo.svg'
    ]) {
      const res = await context.worker.fetch(
        new Request(`https://fastgpt.io${unpublishedPrefixedPath}`),
        mockEnv
      );
      assert.equal(res.status, 404, `Expected 404 for unpublished ${unpublishedPrefixedPath}`);
    }

    // Unknown foreign locales must return 404 instead of silently serving English 200 duplicates.
    for (const unknownLocalePath of ['/fr/price', '/de/price', '/ko/price']) {
      const res = await context.worker.fetch(
        new Request(`https://fastgpt.io${unknownLocalePath}`),
        mockEnv
      );
      assert.equal(res.status, 404, `Expected 404 for unknown locale ${unknownLocalePath}`);
    }

    // Published non-English IO locales still fall back to English for untranslated subpaths.
    const jaFallbackRes = await context.worker.fetch(
      new Request('https://fastgpt.io/ja/price'),
      mockEnv
    );
    assert.equal(jaFallbackRes.status, 200);
    assert.equal(await jaFallbackRes.text(), 'OK:/price');

    // Traditional Chinese on fastgpt.io must NOT be caught by /zh redirect rules.
    const zhHantRes = await context.worker.fetch(
      new Request('https://fastgpt.io/zh-hant/contact'),
      mockEnv
    );
    assert.equal(zhHantRes.status, 200);

    // Canonical lowercase FAQ must remain HTTP 200.
    const canonicalFaqRes = await context.worker.fetch(
      new Request('https://fastgpt.io/faq/how-to-check-the-number'),
      mockEnv
    );
    assert.equal(canonicalFaqRes.status, 200);

    // Lowercase non-existent FAQ (with or without trailing %3F/%3f) and decoded-slash segments must remain real 404.
    for (const missingLowerPath of [
      '/faq/definitely-missing-lower-slug',
      '/faq/definitely-missing-lower-slug%3F',
      '/faq/definitely-missing-lower-slug%3f',
      '/faq/definitely-missing-lower-slug%3F/',
      '/faq/definitely-missing-lower-slug%3F?utm_source=test',
      '/faq/definitely-missing-lower-slug%2C',
      '/faq/definitely-missing-lower-slug%27',
      '/faq/How-to-foo%2Fbar',
      '/en/faq/How-to-foo%2Fbar',
      '/zh/faq/How-to-foo%2Fbar',
      '/ja/faq/How-to-foo%2Fbar',
      '/faq/%3F',
      '/faq/%3f'
    ]) {
      const missingLowerRes = await context.worker.fetch(
        new Request(`https://fastgpt.io${missingLowerPath}`),
        mockEnv
      );
      assert.equal(missingLowerRes.status, 404, `Expected 404 for ${missingLowerPath}`);
      assert.equal(
        missingLowerRes.headers.get('location'),
        null,
        `Unexpected Location header for ${missingLowerPath}`
      );
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('Real Nginx stops /troubleshoot & bare directory redirect loops and serves legacy FAQ 301s', async () => {
  const probe = spawnSync('nginx', ['-v'], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) {
    assert.fail('nginx binary is required to verify production CN routing');
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fastgpt-p0-nginx-'));
  let child;
  try {
    const outDir = path.join(tempDir, 'out');
    const nextDir = path.join(tempDir, '.next');
    fs.mkdirSync(path.join(outDir, 'troubleshoot'), { recursive: true });
    fs.mkdirSync(path.join(outDir, 'deploy'), { recursive: true });
    fs.mkdirSync(path.join(outDir, 'ads'), { recursive: true });
    fs.mkdirSync(path.join(outDir, 'images'), { recursive: true });
    fs.mkdirSync(path.join(outDir, 'blog', 'index-dir'), { recursive: true });
    fs.mkdirSync(path.join(outDir, 'faq'), { recursive: true });
    fs.mkdirSync(path.join(outDir, 'contact'), { recursive: true });
    fs.mkdirSync(path.join(outDir, 'industry', 'index-layout'), { recursive: true });
    fs.mkdirSync(path.join(outDir, 'guide'), { recursive: true });
    fs.mkdirSync(path.join(outDir, 'zh'), { recursive: true });
    fs.mkdirSync(path.join(outDir, '_next', 'static'), { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), '<h1>Home</h1>');
    fs.writeFileSync(path.join(outDir, '404.html'), '<h1>404</h1>');
    fs.writeFileSync(path.join(outDir, '_not-found.html'), '<h1>Not Found</h1>');
    fs.writeFileSync(path.join(outDir, 'price.html'), '<h1>Price</h1>');
    fs.writeFileSync(path.join(outDir, 'faq.html'), '<h1>FAQ Hub</h1>');
    fs.writeFileSync(path.join(outDir, 'contact.html'), '<h1>Contact</h1>');
    fs.writeFileSync(path.join(outDir, 'contact', 'embed.html'), '<h1>Contact Embed</h1>');
    fs.writeFileSync(path.join(outDir, 'zh.html'), '<h1>Prefixed ZH</h1>');
    fs.writeFileSync(path.join(outDir, 'zh', 'contact.html'), '<h1>Prefixed ZH Contact</h1>');
    fs.writeFileSync(path.join(outDir, 'logo.svg'), '<svg/>');
    fs.writeFileSync(path.join(outDir, 'robots.txt'), 'User-Agent: *\n');
    fs.writeFileSync(path.join(outDir, 'images', 'sample.png'), 'png');
    fs.writeFileSync(path.join(outDir, 'blog.html'), '<h1>Blog Hub</h1>');
    fs.writeFileSync(path.join(outDir, 'blog', 'published-post.html'), '<h1>Blog post</h1>');
    fs.writeFileSync(path.join(outDir, 'blog', 'index-dir', 'index.html'), '<h1>Nested Blog Index</h1>');
    fs.writeFileSync(path.join(outDir, 'blog', 'notes.txt'), 'Original text\n');
    fs.writeFileSync(path.join(outDir, 'blog', '__next._tree.txt.html'), 'Unexpected HTML fallback');
    fs.writeFileSync(path.join(outDir, '_next', 'static', 'test.js'), 'console.log(1);');
    fs.writeFileSync(
      path.join(outDir, 'industry', 'biomed-d001-c001-f001.html'),
      '<h1>Industry Article</h1>'
    );
    fs.writeFileSync(
      path.join(outDir, 'industry', 'finance-d001-c040-f001.html'),
      '<h1>Finance Industry Article</h1>'
    );
    const migratedFinSuffixes = fs
      .readdirSync(path.join(ROOT, 'src', 'content', 'industry', 'zh'))
      .filter((name) => name.startsWith('finace-') && name.endsWith('.md'))
      .sort()
      .map((name) => name.slice('finace-'.length, -'.md'.length));
    assert.equal(migratedFinSuffixes.length, 1080, 'Expected all 1,080 migrated finace-* slugs');
    for (const suffix of migratedFinSuffixes) {
      fs.writeFileSync(
        path.join(outDir, 'industry', `finace-${suffix}.html`),
        `<h1>Industry finace-${suffix}</h1>`
      );
    }
    fs.writeFileSync(
      path.join(outDir, 'industry', 'index-layout', 'index.html'),
      '<h1>Industry Index Layout</h1>'
    );
    fs.writeFileSync(path.join(outDir, 'guide', 'published-guide.html'), '<h1>Guide</h1>');
    fs.writeFileSync(path.join(outDir, 'tech-center.html'), '<h1>Tech Center</h1>');
    fs.writeFileSync(path.join(outDir, 'troubleshoot.html'), '<h1>Troubleshoot Hub</h1>');
    fs.writeFileSync(path.join(outDir, 'troubleshoot', 'sample.html'), '<h1>Article</h1>');
    fs.writeFileSync(path.join(outDir, 'deploy', 'sample.html'), '<h1>Deploy</h1>');
    fs.writeFileSync(path.join(outDir, 'ads', 'sample.html'), '<h1>Ad</h1>');
    fs.writeFileSync(path.join(outDir, 'wiki.html'), '<h1>CN Wiki</h1>');
    fs.writeFileSync(
      path.join(outDir, 'faq', 'what-does-ai-inference-speed.html'),
      '<h1>Canonical FAQ</h1>'
    );
    fs.writeFileSync(
      path.join(outDir, 'faq', 'how-to-quickly-create-a-demo-prototype-using-ai.html'),
      '<h1>Canonical Demo Prototype FAQ</h1>'
    );
    fs.writeFileSync(
      path.join(outDir, 'faq', 'why-is-few-shot-learning-useful.html'),
      '<h1>Canonical Few-Shot FAQ</h1>'
    );
    fs.writeFileSync(
      path.join(outDir, 'faq', 'what-does-knowledge-distillation-mean.html'),
      '<h1>Canonical Knowledge Distillation FAQ</h1>'
    );
    fs.writeFileSync(
      path.join(outDir, 'faq', 'what-does-llm-mean.html'),
      '<h1>Canonical LLM FAQ</h1>'
    );
    for (const faqSlug of [
      'how-knowledge-bases-help-new-employees-get-up-to-speed-quickly',
      'can-ai-transform-customer-suggestions-into-r-d-tasks',
      'can-ai-analyze-competitors-marketing-strategies',
      'how-to-make-knowledge-q-a-more-interesting-with-ai',
      'what-is-rlhf-reinforcement-learning-from-human-feedback-training',
      'how-to-isolate-development-testing-and-production-environments-for-ai-agents'
    ]) {
      fs.writeFileSync(
        path.join(outDir, 'faq', `${faqSlug}.html`),
        `<h1>Canonical ${faqSlug}</h1>`
      );
    }

    const { cnRedirects } = buildRedirects(ROOT);
    const legacyFaqMaps = buildLegacyFaqMaps(ROOT);
    writeNginxRedirectMap(nextDir, cnRedirects, {}, legacyFaqMaps);

    // Verify parseNginxRedirectMap stays strictly scoped to $locale_redirect_target.
    const parsedMap = parseNginxRedirectMap(
      fs.readFileSync(path.join(nextDir, 'nginx-redirects.conf'), 'utf8')
    );
    assert.equal(parsedMap.size, cnRedirects.size);

    const port = await getFreePort();
    const nginxSite = fs
      .readFileSync(path.join(ROOT, 'nginx.conf'), 'utf8')
      .replace('listen 80;', `listen 127.0.0.1:${port};`)
      .replace('root /usr/share/nginx/html;', `root ${JSON.stringify(outDir)};`)
      .replace(
        'include /etc/nginx/generated-redirects.conf;',
        `include ${JSON.stringify(path.join(nextDir, 'nginx-redirects.conf'))};`
      )
      .replaceAll(
        'include /etc/nginx/security-headers.conf;',
        `include ${JSON.stringify(path.join(ROOT, 'nginx-security-headers.conf'))};`
      )
      .replaceAll(
        'include /etc/nginx/embeddable-security-headers.conf;',
        `include ${JSON.stringify(path.join(ROOT, 'nginx-embeddable-security-headers.conf'))};`
      );

    const confPath = path.join(tempDir, 'main.conf');
    fs.writeFileSync(
      confPath,
      [
        `error_log ${JSON.stringify(path.join(tempDir, 'error.log'))};`,
        `pid ${JSON.stringify(path.join(tempDir, 'nginx.pid'))};`,
        'events {}',
        'http {',
        `  access_log ${JSON.stringify(path.join(tempDir, 'access.log'))};`,
        nginxSite,
        '}'
      ].join('\n')
    );

    const check = spawnSync('nginx', ['-p', tempDir, '-c', confPath, '-t'], { encoding: 'utf8' });
    assert.equal(check.status, 0, `nginx -t failed:\n${check.stderr}`);

    child = spawn('nginx', ['-p', tempDir, '-c', confPath, '-g', 'daemon off;'], {
      stdio: 'ignore'
    });
    for (let i = 0; i < 40; i += 1) {
      try {
        await httpGet(port, '/');
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 50));
      }
    }

    // 1. Root & /troubleshoot hub return 200 with 0 redirects.
    const homeRes = await httpGet(port, '/');
    assert.equal(homeRes.status, 200);
    const tsRes = await httpGet(port, '/troubleshoot');
    assert.equal(tsRes.status, 200);
    assert(tsRes.body.includes('Troubleshoot Hub'));

    // 2. Trailing slash strips via relative Location (never downgrading to http://) and keeps query
    // only for existing exported pages, resolving to 200 on follow-up.
    for (const [reqPath, expectedLocation, expectedSnippet] of [
      ['/troubleshoot/?utm=1', '/troubleshoot?utm=1', 'Troubleshoot Hub'],
      ['/price/?utm=1', '/price?utm=1', 'Price'],
      ['/contact/?utm=1', '/contact?utm=1', 'Contact'],
      ['/contact/embed/?utm=1', '/contact/embed?utm=1', 'Contact Embed'],
      ['/blog/?utm=1', '/blog?utm=1', 'Blog Hub'],
      ['/blog/published-post/?utm=1', '/blog/published-post?utm=1', 'Blog post'],
      ['/industry/index-layout/?utm=1', '/industry/index-layout?utm=1', 'Industry Index Layout'],
      ['/ads/sample/?utm=1', '/ads/sample?utm=1', 'Ad']
    ]) {
      const slashRes = await httpGet(port, reqPath);
      assert.equal(slashRes.status, 301, `Expected 301 for ${reqPath}`);
      assert.equal(slashRes.location, expectedLocation, `Location mismatch for ${reqPath}`);
      const landed = await httpGet(port, expectedLocation);
      assert.equal(landed.status, 200, `Expected 200 for ${expectedLocation}`);
      assert(
        landed.body.includes(expectedSnippet),
        `Expected ${expectedLocation} body to contain ${expectedSnippet}`
      );
    }

    // 2b. Nonexistent paths, bare directories, reserved/error routes, and non-page paths with
    // trailing slashes return direct 404 with no Location header (never 301 -> 404 chains).
    for (const missingSlashPath of [
      '/admin/',
      '/admin/?utm=1',
      '/nonexistent/',
      '/ads/',
      '/images/',
      '/images/sample.png/',
      '/404/',
      '/404/?utm=1',
      '/index/',
      '/INDEX/',
      '/_not-found/',
      '/industry/index-layout/index/',
      '/blog/__next._tree.txt/',
      '/blog/notes.txt/',
      '/blog/index-dir/',
      '/blog/missing-post/',
      '/logo.svg/',
      '/price.html/',
      '//evil.com/'
    ]) {
      const res = await httpGet(port, missingSlashPath);
      assert.equal(res.status, 404, `Expected direct 404 for ${missingSlashPath}`);
      assert.equal(res.location, undefined, `Unexpected Location header for ${missingSlashPath}`);
    }

    // 3. Remaining technical section roots redirect to filtered Tech Center, while leaf pages stay 200.
    const deployRes = await httpGet(port, '/deploy');
    assert.equal(deployRes.status, 301);
    assert.equal(deployRes.location, '/tech-center?category=deploy');
    const deploySlash = await httpGet(port, '/deploy/?utm=1');
    assert.equal(deploySlash.status, 301);
    assert.equal(deploySlash.location, '/tech-center?category=deploy&utm=1');
    const deployLeaf = await httpGet(port, '/deploy/sample');
    assert.equal(deployLeaf.status, 200);

    // 3b. Bare content directory without index or hub (/ads) returns clean 404, NOT 301 loop.
    const adsRes = await httpGet(port, '/ads');
    assert.equal(adsRes.status, 404);

    assert.equal((await httpGet(port, '/blog/__next._tree.txt?_rsc=test')).status, 404);
    const errors = fs.readFileSync(path.join(tempDir, 'error.log'), 'utf8');
    assert.doesNotMatch(errors, /__next\._tree\.txt/);

    const notes = await httpGet(port, '/blog/notes.txt');
    assert.equal(notes.status, 200);
    assert.equal(notes.body, 'Original text\n');
    const post = await httpGet(port, '/blog/published-post');
    assert.equal(post.status, 200);
    assert.equal(post.body, '<h1>Blog post</h1>');

    // 4. Legacy uppercase, cross-host published /en/*, & locale-prefixed FAQ URLs return exact 301s.
    const nginxRedirectCases = [
      ['/pricing/?utm=1', 'https://fastgpt.cn/price?utm=1'],
      ['/en', 'https://fastgpt.io/'],
      ['/en/price?utm=1', 'https://fastgpt.io/price?utm=1'],
      [
        '/en/faq/category/deployment-and-security',
        'https://fastgpt.io/faq/category/deployment-and-security'
      ],
      ['/zh', 'https://fastgpt.cn/'],
      ['/zh/', 'https://fastgpt.cn/'],
      ['/zh-CN', 'https://fastgpt.cn/'],
      ['/zh-hans', 'https://fastgpt.cn/'],
      ['/zh-Hans/', 'https://fastgpt.cn/'],
      ['/zh-HANS/?utm=1', 'https://fastgpt.cn/?utm=1'],
      ['/zh-sg', 'https://fastgpt.cn/'],
      ['/zh/faq', 'https://fastgpt.cn/faq'],
      ['/ZH-HANS/faq/', 'https://fastgpt.cn/faq'],
      ['/zh/price?utm=1', 'https://fastgpt.cn/price?utm=1'],
      ['/zh/price/?utm=1', 'https://fastgpt.cn/price?utm=1'],
      ['/zh-CN/price?utm=1', 'https://fastgpt.cn/price?utm=1'],
      ['/zh-hans/price?utm=1', 'https://fastgpt.cn/price?utm=1'],
      ['/zh-SG/price?utm=1', 'https://fastgpt.cn/price?utm=1'],
      ['/zh-sg//price', 'https://fastgpt.cn/price'],
      ['/zh/industry/../price?utm=1', 'https://fastgpt.cn/price?utm=1'],
      ['/zh%2fprice?utm=1', 'https://fastgpt.cn/price?utm=1'],
      ['/zh/contact', 'https://fastgpt.cn/contact'],
      ['/zh/contact/embed?source=test', 'https://fastgpt.cn/contact/embed?source=test'],
      ['/zh-hans/contact/embed?source=test', 'https://fastgpt.cn/contact/embed?source=test'],
      ['/zh-Hans/contact/embed/?source=test', 'https://fastgpt.cn/contact/embed?source=test'],
      [
        '/zh/industry/biomed-d001-c001-f001?utm=1',
        'https://fastgpt.cn/industry/biomed-d001-c001-f001?utm=1'
      ],
      [
        '/zh-hans/industry/biomed-d001-c001-f001',
        'https://fastgpt.cn/industry/biomed-d001-c001-f001'
      ],
      [
        '/zh-SG/industry/biomed-d001-c001-f001/?utm=1',
        'https://fastgpt.cn/industry/biomed-d001-c001-f001?utm=1'
      ],
      ['/zh/industry/index-layout', 'https://fastgpt.cn/industry/index-layout'],
      ['/zh-hans/industry/index-layout/?utm=1', 'https://fastgpt.cn/industry/index-layout?utm=1'],
      ['/zh/guide/published-guide', 'https://fastgpt.cn/guide/published-guide'],
      ['/ja', 'https://fastgpt.io/ja'],
      ['/ja/price?utm=1', 'https://fastgpt.io/ja/price?utm=1'],
      ['/ja/blog', 'https://fastgpt.io/ja/blog'],
      ['/zh-hant', 'https://fastgpt.io/zh-hant'],
      ['/zh-hant/price?utm=1', 'https://fastgpt.io/zh-hant/price?utm=1'],
      ['/zh-hant/contact', 'https://fastgpt.io/zh-hant/contact'],
      ['/zh-hant/contact/embed', 'https://fastgpt.io/zh-hant/contact/embed'],
      ['/ar', 'https://fastgpt.io/ar'],
      ['/vi/price', 'https://fastgpt.io/vi/price'],
      [
        '/ja/faq/What-does-AI-inference-speed',
        'https://fastgpt.io/faq/what-does-ai-inference-speed'
      ],
      ['/ja/faq/Deleted-Historical-Slug', 'https://fastgpt.io/faq'],
      [
        '/zh/faq/How-to-quickly-create-a?k=1',
        'https://fastgpt.cn/faq/how-to-quickly-create-a-demo-prototype-using-ai?k=1'
      ],
      [
        '/zh-hans/faq/How-to-quickly-create-a?k=1',
        'https://fastgpt.cn/faq/how-to-quickly-create-a-demo-prototype-using-ai?k=1'
      ],
      ['/zh-sg/faq/Deleted-Historical-Slug', 'https://fastgpt.cn/faq'],
      [
        '/en/faq/How-Enterprises-Can-Plan-the',
        'https://fastgpt.io/faq/how-enterprises-can-plan-the-security-architecture-of-ai-agents'
      ],
      [
        '/zh/faq/How-to-quickly-create-a/?k=1',
        'https://fastgpt.cn/faq/how-to-quickly-create-a-demo-prototype-using-ai?k=1'
      ],
      [
        '/faq/What-does-AI-inference-speed',
        'https://fastgpt.cn/faq/what-does-ai-inference-speed'
      ],
      [
        '/faq/What-does-AI-inference-speed/?k=1',
        'https://fastgpt.cn/faq/what-does-ai-inference-speed?k=1'
      ],
      [
        '/faq/Why-is-few-shot-learning-useful%3F',
        'https://fastgpt.cn/faq/why-is-few-shot-learning-useful'
      ],
      [
        '/faq/Why-is-few-shot-learning-useful%3F?utm_source=test',
        'https://fastgpt.cn/faq/why-is-few-shot-learning-useful?utm_source=test'
      ],
      [
        '/faq/Why-is-few-shot-learning-useful%3f/',
        'https://fastgpt.cn/faq/why-is-few-shot-learning-useful'
      ],
      ['/zh/faq/What-does-LLM-mean%3F', 'https://fastgpt.cn/faq/what-does-llm-mean'],
      [
        '/zh/faq/What-does-LLM-mean%3F?utm_source=test',
        'https://fastgpt.cn/faq/what-does-llm-mean?utm_source=test'
      ],
      [
        '/zh-hans/faq/What-does-LLM-mean%3f/?utm_source=test',
        'https://fastgpt.cn/faq/what-does-llm-mean?utm_source=test'
      ],
      [
        '/en/faq/Can-Transformers-process-images%3F',
        'https://fastgpt.io/faq/can-transformers-process-images'
      ],
      [
        '/en/faq/Can-Transformers-process-images%3f?utm_source=test',
        'https://fastgpt.io/faq/can-transformers-process-images?utm_source=test'
      ],
      [
        '/ja/faq/What-does-knowledge-distillation-mean%3F',
        'https://fastgpt.io/faq/what-does-knowledge-distillation-mean'
      ],
      [
        '/ja/faq/What-does-knowledge-distillation-mean%3f?utm_source=test',
        'https://fastgpt.io/faq/what-does-knowledge-distillation-mean?utm_source=test'
      ],
      [
        '/faq/what-does-knowledge-distillation-mean%3F',
        'https://fastgpt.cn/faq/what-does-knowledge-distillation-mean'
      ],
      [
        '/faq/what-does-knowledge-distillation-mean%3f',
        'https://fastgpt.cn/faq/what-does-knowledge-distillation-mean'
      ],
      [
        '/faq/what-does-knowledge-distillation-mean%3F/?utm_source=test',
        'https://fastgpt.cn/faq/what-does-knowledge-distillation-mean?utm_source=test'
      ],
      [
        '/faq/what-does-knowledge-distillation-mean%3F%3F',
        'https://fastgpt.cn/faq/what-does-knowledge-distillation-mean'
      ],
      ['/zh/faq/Deleted-Historical-Slug', 'https://fastgpt.cn/faq'],
      ['/zh/faq/Non-Existent-Legacy-Slug%3F', 'https://fastgpt.cn/faq'],
      ['/zh-hans/faq/Non-Existent-Legacy-Slug%3f', 'https://fastgpt.cn/faq'],
      ['/en/faq/Deleted-Historical-Slug', 'https://fastgpt.io/faq'],
      ['/en/faq/Non-Existent-Legacy-Slug%3F', 'https://fastgpt.io/faq'],
      ['/ja/faq/Non-Existent-Legacy-Slug%3F', 'https://fastgpt.io/faq'],
      ['/faq/Non-Existent-Upper-Slug%3F', 'https://fastgpt.cn/faq'],
      [
        '/faq/How-knowledge-bases-help-new?utm_source=test',
        'https://fastgpt.cn/faq/how-knowledge-bases-help-new-employees-get-up-to-speed-quickly?utm_source=test'
      ],
      [
        '/zh/faq/Can-AI-transform-customer-suggestions?utm_source=test',
        'https://fastgpt.cn/faq/can-ai-transform-customer-suggestions-into-r-d-tasks?utm_source=test'
      ],
      [
        '/en/faq/Is-zero-shot-learning-highly-dependent?utm_source=test',
        'https://fastgpt.io/faq/is-zero-shot-learning-highly-dependent-on-large-models?utm_source=test'
      ],
      [
        "/faq/Can-AI-analyze-competitors'-marketing?utm_source=test",
        'https://fastgpt.cn/faq/can-ai-analyze-competitors-marketing-strategies?utm_source=test'
      ],
      [
        '/faq/Can-AI-analyze-competitors%27-marketing?utm_source=test',
        'https://fastgpt.cn/faq/can-ai-analyze-competitors-marketing-strategies?utm_source=test'
      ],
      [
        "/ja/faq/How-AI-Improves-Teachers'-Teaching?utm_source=test",
        'https://fastgpt.io/faq/how-ai-improves-teachers-teaching-experience?utm_source=test'
      ],
      [
        '/ja/faq/How-AI-Improves-Teachers%27-Teaching?utm_source=test',
        'https://fastgpt.io/faq/how-ai-improves-teachers-teaching-experience?utm_source=test'
      ],
      [
        '/zh/faq/How-to-make-knowledge-Q%26A?utm_source=test',
        'https://fastgpt.cn/faq/how-to-make-knowledge-q-a-more-interesting-with-ai?utm_source=test'
      ],
      [
        '/en/faq/How-to-make-knowledge-Q%26A?utm_source=test',
        'https://fastgpt.io/faq/how-to-make-knowledge-q-a-more-interesting-with-ai?utm_source=test'
      ],
      [
        "/en/faq/What-problems-can-the-company's?utm_source=test",
        'https://fastgpt.io/faq/what-problems-can-the-company-s-internal-knowledge-base-solve?utm_source=test'
      ],
      [
        '/en/faq/What-problems-can-the-company%27s-internal-knowledge-base-solve?utm_source=test',
        'https://fastgpt.io/faq/what-problems-can-the-company-s-internal-knowledge-base-solve?utm_source=test'
      ],
      [
        '/faq/What-is-RLHF-(Reinforcement-Learning?utm_source=test',
        'https://fastgpt.cn/faq/what-is-rlhf-reinforcement-learning-from-human-feedback-training?utm_source=test'
      ],
      [
        '/faq/What-is-RLHF-%28Reinforcement-Learning?utm_source=test',
        'https://fastgpt.cn/faq/what-is-rlhf-reinforcement-learning-from-human-feedback-training?utm_source=test'
      ],
      [
        '/faq/How-to-isolate-development,-testing,?utm_source=test',
        'https://fastgpt.cn/faq/how-to-isolate-development-testing-and-production-environments-for-ai-agents?utm_source=test'
      ],
      [
        '/faq/How-to-isolate-development%2C-testing%2C?utm_source=test',
        'https://fastgpt.cn/faq/how-to-isolate-development-testing-and-production-environments-for-ai-agents?utm_source=test'
      ],
      ['/faq/What-is-the-main-difference', 'https://fastgpt.cn/faq']
    ];
    for (const [reqPath, expectedLocation] of nginxRedirectCases) {
      const res = await httpGet(port, reqPath);
      assert.equal(res.status, 301, `Expected 301 for ${reqPath}`);
      assert.equal(res.location, expectedLocation, `Location mismatch for ${reqPath}`);
      const targetUrl = new URL(res.location);
      if (targetUrl.origin === 'https://fastgpt.cn') {
        const landed = await httpGet(port, `${targetUrl.pathname}${targetUrl.search}`);
        assert.equal(
          landed.status,
          200,
          `Same-host 301 target for ${reqPath} must land on 200: ${targetUrl.pathname}${targetUrl.search}`
        );
      }
    }

    // 4b. Unpublished, uppercase, reserved, nested-locale, and static-asset prefixed routes must return 404 on fastgpt.cn.
    for (const unpublishedPath of [
      '/en/wiki',
      '/en/definitely-unpublished-route',
      '/zh/definitely-unpublished-route',
      '/zh-hans/definitely-unpublished-route',
      '/zh/industry/definitely-unpublished-route',
      '/zh//evil.com/path',
      '/zh/PRICE',
      '/zh-hans/CONTACT/embed',
      '/zh/index',
      '/zh-HANS/index/',
      '/zh/404',
      '/zh-sg/404?utm=1',
      '/zh/_not-found',
      '/zh/zh',
      '/zh/en',
      '/zh/zh/price',
      '/zh/zh/contact',
      '/zh/en/price',
      '/zh/ja/price',
      '/zh/zh-hant/contact',
      '/zh/logo.svg',
      '/zh/robots.txt',
      '/zh/_next/static/test.js',
      '/zh/pricing',
      '/zh/docs',
      '/ja/guide',
      '/ja/definitely-unpublished-route',
      '/fr/price',
      '/de',
      '/faq/definitely-missing-lower-slug%3F',
      '/faq/definitely-missing-lower-slug%3f',
      '/faq/definitely-missing-lower-slug%3F/',
      '/faq/definitely-missing-lower-slug%3F?utm_source=test',
      '/faq/definitely-missing-lower-slug%2C',
      '/faq/definitely-missing-lower-slug%27',
      '/faq/How-to-foo%2Fbar',
      '/en/faq/How-to-foo%2Fbar',
      '/zh/faq/How-to-foo%2Fbar',
      '/faq/%3F',
      '/faq/%3f'
    ]) {
      const res = await httpGet(port, unpublishedPath);
      assert.equal(res.status, 404, `Expected 404 for ${unpublishedPath}`);
      assert.equal(res.location, undefined, `Unexpected Location header for ${unpublishedPath}`);
    }

    // 5. Canonical lowercase FAQ stays HTTP 200.
    const canonicalRes = await httpGet(port, '/faq/what-does-ai-inference-speed');
    assert.equal(canonicalRes.status, 200);

    // 6. Legacy /industry/fin-* URLs redirect 1:1 to exported /industry/finace-* pages.
    for (const suffix of migratedFinSuffixes) {
      const legacyPath = `/industry/fin-${suffix}`;
      const expectedTarget = `/industry/finace-${suffix}`;
      const redirectRes = await httpGet(port, legacyPath);
      assert.equal(redirectRes.status, 301, `Expected 301 for ${legacyPath}`);
      assert.equal(redirectRes.location, expectedTarget, `Location mismatch for ${legacyPath}`);
      const targetRes = await httpGet(port, expectedTarget);
      assert.equal(targetRes.status, 200, `Expected 200 for ${expectedTarget}`);
    }

    await verifyContainerPublication({ port }, outDir);

    for (const missingFinPath of [
      '/industry/fin-does-not-exist?utm_source=baidu',
      '/industry/fin-D001-c045-f001',
      '/industry/fin-D001-c045-f001/',
      '/industry/FIN-d001-c045-f001',
      '/INDUSTRY/fin-d001-c045-f001',
      '/industry/fin-',
      '/industry/fin-d001-c045-f001.html',
      '/industry/fin-d001-c045-f001/__next._tree.txt?_rsc=test'
    ]) {
      const res = await httpGet(port, missingFinPath);
      assert.equal(res.status, 404, `Expected direct 404 for ${missingFinPath}`);
      assert.equal(res.location, undefined, `Unexpected redirect for ${missingFinPath}`);
    }
  } finally {
    if (child && child.exitCode === null) {
      child.kill('SIGTERM');
      await new Promise((resolve) => child.once('exit', resolve));
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
