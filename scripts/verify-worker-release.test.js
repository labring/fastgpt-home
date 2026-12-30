const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { load } = require('js-yaml');
const {
  buildLegacyFaqMaps,
  buildRedirects,
  parseWorkerRedirectMap,
  writeCloudflareWorker
} = require('./lib/redirects');
const { retainFailureArtifacts } = require('./lib/release-artifacts');
const { inspectWorkerAssets, verifyWorkerArtifact } = require('./lib/worker-publication');
const {
  getAvailablePort,
  normalizeRedirectLocation,
  startWrangler,
  waitForWrangler,
  stopWrangler
} = require('./verify-worker-release');

function createWorkerArtifact({ assetsIgnore = '/_worker.js\n', legacyRedirects = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fastgpt-worker-artifact-'));
  const outDir = path.join(root, 'out');
  fs.mkdirSync(outDir);
  for (const file of ['index.html', '404.html', 'robots.txt', 'sitemap.xml']) {
    fs.writeFileSync(path.join(outDir, file), file);
  }
  fs.writeFileSync(path.join(outDir, '_worker.js'), 'export default { fetch() {} };');
  fs.writeFileSync(path.join(outDir, '.assetsignore'), assetsIgnore);
  fs.writeFileSync(path.join(outDir, '_headers'), '');
  if (legacyRedirects) fs.writeFileSync(path.join(outDir, '_redirects'), '');
  const configPath = path.join(root, 'wrangler.json');
  fs.writeFileSync(
    configPath,
    JSON.stringify({
      name: 'fastgpt-io-worker',
      main: './out/_worker.js',
      compatibility_date: '2026-09-23',
      workers_dev: true,
      assets: {
        directory: './out',
        binding: 'ASSETS',
        run_worker_first: ['/*', '!/sitemap.xml', '!/sitemap-shards/*'],
        not_found_handling: '404-page'
      }
    })
  );
  return { root, outDir, configPath };
}

test('Worker redirect comparison ignores origin and preserves path and query', () => {
  const pathAndQuery = '/faq/can-ai-agent-be-integrated?worker_probe=1&keep=%E4%B8%AD';

  assert.equal(
    normalizeRedirectLocation(`http://127.0.0.1:41333${pathAndQuery}`),
    pathAndQuery
  );
  assert.equal(normalizeRedirectLocation(`https://fastgpt.io${pathAndQuery}`), pathAndQuery);
  assert.notEqual(
    normalizeRedirectLocation(`https://fastgpt.io${pathAndQuery}`),
    normalizeRedirectLocation('https://fastgpt.io/faq/different?worker_probe=1&keep=%E4%B8%AD')
  );
});

test('Worker artifact validates its deployment contract and hides the entrypoint', () => {
  const fixture = createWorkerArtifact();
  try {
    const result = verifyWorkerArtifact({ ...fixture, wranglerVersion: '4.136.3' });
    assert.equal(result.assetCount, 4);
    assert.equal(result.largestAssetBytes, 'sitemap.xml'.length);
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('production Worker uses the fastgpt.io Custom Domain while Preview stays isolated', () => {
  const projectRoot = path.join(__dirname, '..');
  const productionConfigPath = path.join(projectRoot, 'wrangler.production.json');
  const productionConfig = JSON.parse(fs.readFileSync(productionConfigPath, 'utf8'));
  const previewConfig = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'wrangler.json'), 'utf8')
  );
  assert.deepEqual(productionConfig.routes, [{ pattern: 'fastgpt.io', custom_domain: true }]);
  assert.equal(previewConfig.routes, undefined);
  const fixture = createWorkerArtifact();
  try {
    fs.writeFileSync(fixture.configPath, JSON.stringify(productionConfig));
    const result = verifyWorkerArtifact({
      ...fixture,
      trustedConfigPath: productionConfigPath,
      wranglerVersion: '4.136.3'
    });
    assert.equal(result.assetCount, 4);
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('Worker artifact accepts relative export and configuration paths', () => {
  const fixture = createWorkerArtifact();
  try {
    const result = verifyWorkerArtifact({
      outDir: path.relative(process.cwd(), fixture.outDir),
      configPath: path.relative(process.cwd(), fixture.configPath),
      wranglerVersion: '4.136.3'
    });
    assert.equal(result.assetCount, 4);
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('Worker artifact rejects a public entrypoint, legacy redirects, and unsupported Wrangler', () => {
  const exposed = createWorkerArtifact({ assetsIgnore: '' });
  const legacy = createWorkerArtifact({ legacyRedirects: true });
  const oldWrangler = createWorkerArtifact();
  try {
    assert.throws(
      () => verifyWorkerArtifact({ ...exposed, wranglerVersion: '4.136.3' }),
      /\.assetsignore.*_worker\.js/i
    );
    assert.throws(
      () => verifyWorkerArtifact({ ...legacy, wranglerVersion: '4.136.3' }),
      /legacy.*_redirects/i
    );
    assert.throws(
      () => verifyWorkerArtifact({ ...oldWrangler, wranglerVersion: '4.33.9' }),
      /Wrangler 4\.34\.0 or newer/
    );
  } finally {
    for (const fixture of [exposed, legacy, oldWrangler]) {
      fs.rmSync(fixture.root, { recursive: true, force: true });
    }
  }
});

test('Worker artifact rejects extra ignore rules and untrusted Wrangler settings', () => {
  const extraIgnore = createWorkerArtifact({ assetsIgnore: '_worker.js\n!_worker.js\n' });
  const extraConfig = createWorkerArtifact();
  const trustedConfig = path.join(extraConfig.root, 'trusted-wrangler.json');
  try {
    fs.writeFileSync(
      path.join(extraConfig.root, 'wrangler.json'),
      JSON.stringify({
        name: 'fastgpt-io-worker',
        main: './out/_worker.js',
        compatibility_date: '2026-09-23',
        workers_dev: true,
        build: { command: 'echo unsafe' },
        assets: {
          directory: './out',
          binding: 'ASSETS',
          run_worker_first: ['/*', '!/sitemap.xml', '!/sitemap-shards/*'],
          not_found_handling: '404-page'
        }
      })
    );
    fs.copyFileSync(path.join(extraConfig.root, 'wrangler.json'), trustedConfig);
    fs.writeFileSync(
      trustedConfig,
      JSON.stringify({
        name: 'fastgpt-io-worker',
        main: './out/_worker.js',
        compatibility_date: '2026-09-23',
        workers_dev: true,
        assets: {
          directory: './out',
          binding: 'ASSETS',
          run_worker_first: ['/*', '!/sitemap.xml', '!/sitemap-shards/*'],
          not_found_handling: '404-page'
        }
      })
    );
    assert.throws(
      () => verifyWorkerArtifact({ ...extraIgnore, wranglerVersion: '4.136.3' }),
      /contain only the _worker\.js exclusion/
    );
    assert.throws(
      () =>
        verifyWorkerArtifact({
          ...extraConfig,
          trustedConfigPath: trustedConfig,
          wranglerVersion: '4.136.3'
        }),
      /differs from the trusted publication profile/
    );
  } finally {
    fs.rmSync(extraIgnore.root, { recursive: true, force: true });
    fs.rmSync(extraConfig.root, { recursive: true, force: true });
  }
});

test('Worker Static Assets enforce both file-count and largest-file limits', () => {
  assert.deepEqual(
    inspectWorkerAssets(
      [
        { path: 'index.html', bytes: 20 },
        { path: 'robots.txt', bytes: 10 }
      ],
      2,
      20
    ),
    { assetCount: 2, largestAssetBytes: 20, largestAssetPath: 'index.html' }
  );
  assert.throws(
    () =>
      inspectWorkerAssets(
        [
          { path: 'a', bytes: 1 },
          { path: 'b', bytes: 1 }
        ],
        1,
        10
      ),
    /contain 2 files; limit is 1/
  );
  assert.throws(
    () => inspectWorkerAssets([{ path: 'large.bin', bytes: 11 }], 1, 10),
    /large\.bin is 11 bytes; limit is 10/
  );
});

test('Nginx compresses XML and gives hashed sitemap shards immutable caching', () => {
  const projectRoot = path.join(__dirname, '..');
  const nginx = fs.readFileSync(path.join(projectRoot, 'nginx.conf'), 'utf8');
  assert.match(nginx, /gzip_types[^;]*\bapplication\/xml\b/);
  assert.match(
    nginx,
    /location \^~ \/sitemap-shards\/[\s\S]*?Cache-Control "public, max-age=31536000, immutable"/
  );
});

test('Worker release uses its dedicated environment credential', () => {
  const workflowPath = path.join(
    __dirname,
    '..',
    '.github/workflows/international-worker-release.yml'
  );
  const workflowSource = fs.readFileSync(workflowPath, 'utf8');
  const workflow = load(workflowSource);
  const triggers = workflow.on || workflow[true];
  const job = workflow.jobs.deploy;
  const credentialSteps = job.steps.filter((step) => step.env?.CLOUDFLARE_API_TOKEN);

  assert.deepEqual(triggers.push.branches, ['main']);
  assert(Object.hasOwn(triggers, 'workflow_dispatch'));
  assert.equal(job.environment, 'international-worker-production');
  assert.equal(job.env.NEXT_PUBLIC_SITE_VARIANT, 'io');
  assert.equal(job.env.NEXT_PUBLIC_FILING_ADDRESS, undefined);
  assert.equal(job.env.NEXT_PUBLIC_POLICE_FILING, undefined);
  assert.equal(credentialSteps.length, 2);
  for (const step of credentialSteps) {
    assert.equal(step.env.CLOUDFLARE_API_TOKEN, '${{ secrets.CLOUDFLARE_WORKER_API_TOKEN }}');
    assert.equal(step.env.CLOUDFLARE_ACCOUNT_ID, '${{ vars.CLOUDFLARE_ACCOUNT_ID }}');
  }
  assert.doesNotMatch(workflowSource, /secrets\.CLOUDFLARE_API_TOKEN/);
});

test('Preview deploy and cleanup use the isolated Preview environment credential', () => {
  const workflow = (file) =>
    load(fs.readFileSync(path.join(__dirname, '..', '.github/workflows', file), 'utf8'));
  const previewDeploy = workflow('preview-deploy.yml').jobs.deploy;
  const deployAction = previewDeploy.steps.find(
    (step) => step.uses === 'cloudflare/wrangler-action@v3'
  );
  const previewCleanup = workflow('preview-worker-cleanup.yml').jobs.cleanup;

  assert.equal(previewDeploy.environment, 'international-worker-preview');
  assert.equal(
    deployAction.with.apiToken,
    '${{ secrets.CLOUDFLARE_PREVIEW_WORKER_API_TOKEN }}'
  );
  assert.equal(previewCleanup.environment, 'international-worker-preview');
  assert.equal(
    previewCleanup.env.CLOUDFLARE_API_TOKEN,
    '${{ secrets.CLOUDFLARE_PREVIEW_WORKER_API_TOKEN }}'
  );
});

test('Wrangler serves HTML and TXT as Static Assets without attaching them as Worker modules', async () => {
  const fixture = createWorkerArtifact();
  let child;
  try {
    fs.mkdirSync(path.join(fixture.outDir, 'faq'));
    fs.mkdirSync(path.join(fixture.outDir, 'sitemap-shards'));
    fs.writeFileSync(path.join(fixture.outDir, 'sitemap.xml'), '<sitemapindex></sitemapindex>');
    fs.writeFileSync(path.join(fixture.outDir, 'faq/example.html'), '<h1>FAQ fixture</h1>');
    fs.writeFileSync(path.join(fixture.outDir, 'faq/example.txt'), 'FAQ text fixture');
    fs.writeFileSync(
      path.join(fixture.outDir, 'sitemap-shards', 'sitemap-content-000-aabbccdd.xml'),
      '<urlset></urlset>'
    );
    fs.writeFileSync(
      path.join(fixture.outDir, '_headers'),
      [
        '/*',
        '  Cache-Control: public, max-age=3600, stale-while-revalidate=86400',
        '',
        '/sitemap-shards/*',
        '  ! Cache-Control',
        '  Cache-Control: public, max-age=31536000, immutable',
        ''
      ].join('\n')
    );
    fs.writeFileSync(
      path.join(fixture.outDir, '_worker.js'),
      `export default {
        async fetch(request, env) {
          const asset = await env.ASSETS.fetch(request);
          const response = new Response(asset.body, asset);
          response.headers.set('x-worker-fixture', 'executed');
          return response;
        }
      };`
    );
    const port = await getAvailablePort();
    const runtime = startWrangler(port, path.join(fixture.root, 'state'), fixture.root);
    child = runtime.child;
    await waitForWrangler(port, child, runtime.getOutput);
    for (const [route, body, type] of [
      ['/', 'index.html', /text\/html/],
      ['/faq/example', '<h1>FAQ fixture</h1>', /text\/html/],
      ['/faq/example.txt', 'FAQ text fixture', /text\/plain/]
    ]) {
      const response = await fetch(`http://127.0.0.1:${port}${route}`, {
        redirect: 'manual',
        signal: AbortSignal.timeout(5_000)
      });
      assert.equal(response.status, 200, route);
      assert.equal(response.headers.get('x-worker-fixture'), 'executed', route);
      assert.match(response.headers.get('content-type'), type, route);
      assert.equal(await response.text(), body, route);
    }
    for (const [route, cacheControl] of [
      ['/sitemap.xml', 'public, max-age=3600, stale-while-revalidate=86400'],
      ['/sitemap-shards/sitemap-content-000-aabbccdd.xml', 'public, max-age=31536000, immutable']
    ]) {
      const response = await fetch(`http://127.0.0.1:${port}${route}`, {
        redirect: 'manual',
        signal: AbortSignal.timeout(5_000)
      });
      assert.equal(response.status, 200, route);
      assert.equal(response.headers.get('x-worker-fixture'), null, route);
      assert.equal(response.headers.get('cache-control'), cacheControl, route);
    }
    for (const route of ['/missing', '/_worker.js']) {
      const response = await fetch(`http://127.0.0.1:${port}${route}`, {
        redirect: 'manual',
        signal: AbortSignal.timeout(5_000)
      });
      assert.equal(response.status, 404, route);
      assert.equal(await response.text(), '404.html', route);
    }
    // With --no-bundle, Wrangler recursively reads these same assets as Text modules.
    assert.doesNotMatch(runtime.getOutput(), /Attaching additional modules:/);
  } finally {
    if (child) await stopWrangler(child);
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('Generated IO Worker redirects /zh* to fastgpt.cn and limits fallback to published IO locales on Wrangler', async () => {
  const fixture = createWorkerArtifact();
  let child;
  try {
    const projectRoot = path.join(__dirname, '..');
    fs.writeFileSync(path.join(fixture.outDir, 'price.html'), '<h1>Pricing</h1>');
    fs.mkdirSync(path.join(fixture.outDir, 'faq'), { recursive: true });
    fs.writeFileSync(
      path.join(fixture.outDir, 'faq', 'how-to-check-the-number.html'),
      '<h1>Canonical FAQ</h1>'
    );
    fs.writeFileSync(
      path.join(fixture.outDir, 'faq', 'how-to-check-the-number.txt'),
      'Canonical FAQ RSC'
    );
    const { ioRedirects } = buildRedirects(projectRoot);
    const legacyFaqMaps = buildLegacyFaqMaps(projectRoot);
    writeCloudflareWorker(fixture.outDir, ioRedirects, false, { source: 'test' }, legacyFaqMaps);

    const parsedRedirects = parseWorkerRedirectMap(
      fs.readFileSync(path.join(fixture.outDir, '_worker.js'), 'utf8')
    );
    assert.equal(parsedRedirects.size, ioRedirects.size);
    assert.equal(
      parseWorkerRedirectMap(
        'const redirects = new Map([]);\nconst legacyCnFaqTargets = new Map([["a","b"]]);\n'
      ).size,
      0
    );
    assert.throws(() => parseWorkerRedirectMap('export default {};'), /no redirect map/i);

    fs.copyFileSync(
      path.join(projectRoot, 'wrangler.production.json'),
      path.join(fixture.root, 'wrangler.json')
    );
    const port = await getAvailablePort();
    const runtime = startWrangler(port, path.join(fixture.root, 'state'), fixture.root);
    child = runtime.child;
    await waitForWrangler(port, child, runtime.getOutput);

    for (const zhPrefix of ['/zh', '/zh-hans', '/zh-sg']) {
      const zhRedirect = await fetch(
        `http://127.0.0.1:${port}${zhPrefix}/price?source=worker-release`,
        {
          redirect: 'manual',
          signal: AbortSignal.timeout(5_000)
        }
      );
      assert.equal(zhRedirect.status, 301, `${zhPrefix}/price status`);
      assert.equal(
        zhRedirect.headers.get('location'),
        'https://fastgpt.cn/price?source=worker-release'
      );
    }

    const enRedirect = await fetch(`http://127.0.0.1:${port}/en/price?source=worker-release`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(5_000)
    });
    assert.equal(enRedirect.status, 301, '/en/price status');
    assert.equal(
      normalizeRedirectLocation(enRedirect.headers.get('location')),
      '/price?source=worker-release'
    );

    for (const [reqPath, expectedPath] of [
      [
        '/faq/Why-is-few-shot-learning-useful%3F?source=worker-release',
        '/faq/why-is-few-shot-learning-useful?source=worker-release'
      ],
      [
        '/en/faq/Can-Transformers-process-images%3F?source=worker-release',
        '/faq/can-transformers-process-images?source=worker-release'
      ],
      [
        '/ja/faq/What-does-knowledge-distillation-mean%3F?source=worker-release',
        '/faq/what-does-knowledge-distillation-mean?source=worker-release'
      ],
      [
        '/faq/what-does-knowledge-distillation-mean%3F?source=worker-release',
        '/faq/what-does-knowledge-distillation-mean?source=worker-release'
      ],
      [
        '/faq/what-does-knowledge-distillation-mean%3f?source=worker-release',
        '/faq/what-does-knowledge-distillation-mean?source=worker-release'
      ],
      [
        '/faq/How-knowledge-bases-help-new?source=worker-release',
        '/faq/how-knowledge-bases-help-new-employees-get-up-to-speed-quickly?source=worker-release'
      ],
      [
        '/en/faq/Is-zero-shot-learning-highly-dependent?source=worker-release',
        '/faq/is-zero-shot-learning-highly-dependent-on-large-models?source=worker-release'
      ],
      [
        "/faq/Can-AI-analyze-competitors'-marketing?source=worker-release",
        '/faq/can-ai-analyze-competitors-marketing-strategies?source=worker-release'
      ],
      [
        '/faq/Can-AI-analyze-competitors%27-marketing?source=worker-release',
        '/faq/can-ai-analyze-competitors-marketing-strategies?source=worker-release'
      ],
      [
        "/ja/faq/How-AI-Improves-Teachers'-Teaching?source=worker-release",
        '/faq/how-ai-improves-teachers-teaching-experience?source=worker-release'
      ],
      [
        '/ja/faq/How-AI-Improves-Teachers%27-Teaching?source=worker-release',
        '/faq/how-ai-improves-teachers-teaching-experience?source=worker-release'
      ],
      [
        '/en/faq/How-to-make-knowledge-Q%26A?source=worker-release',
        '/faq/how-to-make-knowledge-q-a-more-interesting-with-ai?source=worker-release'
      ],
      [
        "/en/faq/What-problems-can-the-company's?source=worker-release",
        '/faq/what-problems-can-the-company-s-internal-knowledge-base-solve?source=worker-release'
      ],
      [
        '/en/faq/What-problems-can-the-company%27s-internal-knowledge-base-solve?source=worker-release',
        '/faq/what-problems-can-the-company-s-internal-knowledge-base-solve?source=worker-release'
      ],
      [
        '/faq/What-is-RLHF-%28Reinforcement-Learning?source=worker-release',
        '/faq/what-is-rlhf-reinforcement-learning-from-human-feedback-training?source=worker-release'
      ],
      [
        '/faq/How-to-isolate-development%2C-testing%2C?source=worker-release',
        '/faq/how-to-isolate-development-testing-and-production-environments-for-ai-agents?source=worker-release'
      ],
      ['/faq/What-is-the-main-difference', '/faq'],
      ['/en/faq/How-to-%ZZ', '/faq']
    ]) {
      const faqRedirect = await fetch(`http://127.0.0.1:${port}${reqPath}`, {
        redirect: 'manual',
        signal: AbortSignal.timeout(5_000)
      });
      assert.equal(faqRedirect.status, 301, `${reqPath} status`);
      assert.equal(
        normalizeRedirectLocation(faqRedirect.headers.get('location')),
        expectedPath,
        `${reqPath} location`
      );
    }

    for (const [reqPath, expectedLocation] of [
      [
        '/zh/faq/What-does-LLM-mean%3F?source=worker-release',
        'https://fastgpt.cn/faq/what-does-llm-mean?source=worker-release'
      ],
      [
        '/zh/faq/Can-AI-transform-customer-suggestions?source=worker-release',
        'https://fastgpt.cn/faq/can-ai-transform-customer-suggestions-into-r-d-tasks?source=worker-release'
      ],
      [
        '/zh/faq/How-to-make-knowledge-Q%26A?source=worker-release',
        'https://fastgpt.cn/faq/how-to-make-knowledge-q-a-more-interesting-with-ai?source=worker-release'
      ],
      ['/zh/faq/Non-Existent-Legacy-Slug%3F', 'https://fastgpt.cn/faq']
    ]) {
      const zhFaqRedirect = await fetch(`http://127.0.0.1:${port}${reqPath}`, {
        redirect: 'manual',
        signal: AbortSignal.timeout(5_000)
      });
      assert.equal(zhFaqRedirect.status, 301, `${reqPath} status`);
      assert.equal(zhFaqRedirect.headers.get('location'), expectedLocation, `${reqPath} location`);
    }

    for (const missingRoute of [
      '/zh/__worker_release_missing__',
      '/zh-hans/__worker_release_missing__',
      '/en/__worker_release_missing__',
      '/en/PRICE',
      '/fr/price?source=worker-release',
      '/faq/definitely-missing-lower-slug%3F',
      '/faq/definitely-missing-lower-slug%3f',
      '/faq/definitely-missing-lower-slug%3F/',
      '/faq/definitely-missing-lower-slug%2C',
      '/faq/definitely-missing-lower-slug%2c',
      '/faq/definitely-missing-lower-slug,',
      '/faq/definitely-missing-lower-slug&',
      '/faq/definitely-missing-lower-slug%27',
      '/faq/definitely-missing-lower-slug%28',
      '/faq/definitely-missing-lower-slug%zz',
      '/faq/How-to-foo%2Fbar',
      '/en/faq/How-to-foo%2Fbar',
      '/zh/faq/How-to-foo%2Fbar',
      '/ja/faq/How-to-foo%2Fbar'
    ]) {
      const missingRes = await fetch(`http://127.0.0.1:${port}${missingRoute}`, {
        redirect: 'manual',
        signal: AbortSignal.timeout(5_000)
      });
      assert.equal(missingRes.status, 404, `${missingRoute} status`);
      assert.equal(missingRes.headers.get('location'), null, `${missingRoute} location`);
    }

    for (const [canonicalRoute, expectedBody] of [
      ['/faq/how-to-check-the-number', '<h1>Canonical FAQ</h1>'],
      ['/faq/how-to-check-the-number.txt', 'Canonical FAQ RSC']
    ]) {
      const canonicalRes = await fetch(`http://127.0.0.1:${port}${canonicalRoute}`, {
        redirect: 'manual',
        signal: AbortSignal.timeout(5_000)
      });
      assert.equal(canonicalRes.status, 200, `${canonicalRoute} status`);
      assert.equal(await canonicalRes.text(), expectedBody, `${canonicalRoute} body`);
    }

    const fallback = await fetch(`http://127.0.0.1:${port}/ja/price?source=worker-release`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(5_000)
    });
    const defaultPrice = await fetch(`http://127.0.0.1:${port}/price`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(5_000)
    });
    assert.equal(fallback.status, 200);
    assert.equal(await fallback.text(), await defaultPrice.text());
  } finally {
    if (child) await stopWrangler(child);
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('retainFailureArtifacts preserves export and Next diagnostics while skipping bulky .next trees', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fastgpt-failure-artifacts-'));
  try {
    const nextDir = path.join(root, '.next');
    const outDir = path.join(root, 'out');
    const retainDir = path.join(root, '.release-artifacts');
    const write = (file, contents) => {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, contents);
    };

    write(path.join(nextDir, 'nginx-redirects.conf'), 'map $uri $locale_redirect_target {}');
    write(path.join(nextDir, 'routes-manifest.json'), '{}');
    write(path.join(nextDir, 'cache', 'site-identity.json'), '{"siteVariant":"io"}');
    write(path.join(nextDir, 'cache', 'webpack', 'client-production', '0.pack'), 'bulky-cache');
    write(path.join(nextDir, 'server', 'app', 'faq', 'item.html'), 'bulky-server-tree');
    write(path.join(nextDir, 'static', 'chunks', 'main.js'), 'duplicate-static');
    write(path.join(outDir, 'index.html'), '<h1>Export</h1>');
    write(path.join(outDir, '_worker.js'), 'export default {};');

    const retainedPath = retainFailureArtifacts('io', { nextDir, outDir, retainDir });
    assert.equal(retainedPath, path.join(retainDir, 'io'));
    assert(fs.existsSync(path.join(retainedPath, '.next', 'nginx-redirects.conf')));
    assert(fs.existsSync(path.join(retainedPath, '.next', 'routes-manifest.json')));
    assert(fs.existsSync(path.join(retainedPath, '.next', 'cache', 'site-identity.json')));
    assert(fs.existsSync(path.join(retainedPath, 'out', 'index.html')));
    assert(fs.existsSync(path.join(retainedPath, 'out', '_worker.js')));
    assert(!fs.existsSync(path.join(retainedPath, '.next', 'cache', 'webpack')));
    assert(!fs.existsSync(path.join(retainedPath, '.next', 'server')));
    assert(!fs.existsSync(path.join(retainedPath, '.next', 'static')));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
