const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const providers = [
  [
    'baidu-tongji',
    'NEXT_PUBLIC_BAIDU_TONGJI',
    '49747f8b12850fd2f7824a9b7f3a4467',
    'https://hm.baidu.com/hm.js?'
  ],
  ['clarity-tongji', 'NEXT_PUBLIC_CLARITY_TONGJI', 'ybhfsnxoxi', 'https://www.clarity.ms/tag/']
];

const { outputText } = ts.transpileModule(read('src/app/SiteAnalytics.tsx'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX }
});

function renderScripts(variant, env, identifyRybbitVisitor = () => {}) {
  const Script = () => null;
  const scripts = [];
  const context = {
    exports: {},
    process: { env },
    require: (name) => {
      if (name === '@/lib/siteRouting') return { currentSiteVariant: variant };
      if (name === 'next/script') return { default: Script };
      if (name === '@/lib/rybbitIdentity') return { identifyRybbitVisitor };
      return require(name);
    }
  };
  vm.runInNewContext(outputText, context);
  function visit(node) {
    for (const child of require('react').Children.toArray(node)) {
      if (child.type === Script) scripts.push(child.props);
      else if (child.props) visit(child.props.children);
    }
  }
  visit(context.exports.default());
  return scripts;
}

test('Rybbit readiness identifies once and bounds delayed SDK retries', () => {
  const identityCode = ts.transpileModule(read('src/lib/rybbitIdentity.ts'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS }
  }).outputText;
  for (const readiness of ['ready', 'delayed', 'unavailable']) {
    const calls = [];
    const timers = [];
    let visitorReads = 0;
    const sdk = { identify: (...args) => calls.push(args) };
    const context = {
      exports: {},
      window: { rybbit: readiness === 'ready' ? sdk : undefined },
      require: (name) => {
        assert.equal(name, '@/lib/visitorId');
        return {
          getVisitorId: () => {
            visitorReads++;
            return 'visitor-test';
          }
        };
      },
      setTimeout: (callback, delay) => {
        timers.push({ callback, delay });
        return timers.length;
      }
    };
    vm.runInNewContext(identityCode, context);
    const script = renderScripts(
      'cn',
      { NEXT_PUBLIC_RYBBIT_TONGJI: 'https://track.example.test/script.js' },
      context.exports.identifyRybbitVisitor
    ).find((script) => script.id === 'rybbit-tongji');
    assert.equal(script.strategy, 'lazyOnload');
    script.onLoad?.();
    script.onReady();
    assert.equal(visitorReads, 1, 'A script load should request CRM identity once');
    let retries = 0;
    while (timers.length) {
      const { callback, delay } = timers.shift();
      assert.equal(delay, 200);
      assert(++retries <= 50, 'SDK absence must have a bounded retry budget');
      if (readiness === 'delayed' && retries === 2) context.window.rybbit = sdk;
      callback();
    }
    script.onReady(); // A subsequent component mount must preserve identify idempotency.
    assert.equal(calls.length, readiness === 'unavailable' ? 0 : 1);
    assert.equal(timers.length, 0);
    if (readiness === 'unavailable') assert.equal(retries, 50);
    else
      assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), [
        'visitor-test',
        { identity_source: 'lead_crm', identity_version: 'v1' }
      ]);
  }
});

test('Site analytics preserve vendor queues, scope, loading, and deployment wiring', async () => {
  for (const [scriptId, variable, id, prefix] of providers) {
    const render = (variant, key = id) =>
      renderScripts(variant, { [variable]: key }).find((script) => script.id === scriptId);

    for (const variant of ['io', 'preview']) assert.equal(render(variant), undefined);
    assert.equal(render('cn', ''), undefined);

    const script = render('cn');
    assert.equal(script.strategy, 'afterInteractive');
    assert.equal(typeof script.children, 'string');

    for (const hostname of [
      'fastgpt.cn',
      'fastgpt.io',
      'fastgpt-preview-pr-123.example.workers.dev',
      'localhost',
      'customers.fastgpt.cn',
      'fastgpt.cn.example.com'
    ]) {
      const requests = [];
      const window = { location: { hostname } };
      const document = {
        createElement: () => ({}),
        head: { appendChild: (element) => requests.push(element) },
        getElementsByTagName: () => [
          {
            parentNode: { insertBefore: (element) => requests.push(element) }
          }
        ]
      };
      vm.runInNewContext(script.children, { window, document });
      if (hostname !== 'fastgpt.cn') {
        assert.equal(requests.length, 0, hostname);
        assert.equal(window._hmt, undefined);
        assert.equal(window.clarity, undefined);
        continue;
      }

      assert.equal(requests.length, 1);
      assert.equal(requests[0].src, prefix + id);
      assert.equal(requests[0].async, true);
      if (scriptId === 'baidu-tongji') {
        assert.deepEqual(Array.from(window._hmt[0]), ['_requirePlugin', 'UrlChangeTracker']);
        assert.equal(window._hmt.length, 1, 'The vendor owns initial and SPA pageview counts');
      } else {
        window.clarity('event', 'queued-before-sdk');
        assert.deepEqual(Array.from(window.clarity.q[0]), ['event', 'queued-before-sdk']);
      }
      const queue = window._hmt || window.clarity;
      vm.runInNewContext(script.children, { window, document });
      assert.equal(window._hmt || window.clarity, queue, 'Preserve existing vendor queues');
    }

    const production = require('js-yaml').load(read('.github/workflows/fastgpt-home-image.yml'));
    assert.equal(production.jobs['build-fastgpt-landingpage-images'].env[variable], id);
    assert.ok(read('.env.template').includes(`${variable}=\n`));
  }

  for (const variant of ['cn', 'io', 'preview']) {
    for (let enabled = 0; enabled < 16; enabled++) {
      const env = {
        NEXT_PUBLIC_BAIDU_TONGJI: enabled & 1 ? providers[0][2] : '',
        NEXT_PUBLIC_CLARITY_TONGJI: enabled & 2 ? providers[1][2] : '',
        NEXT_PUBLIC_RYBBIT_TONGJI: enabled & 4 ? 'https://track.fastgpt.cn/script.js' : '',
        NEXT_PUBLIC_RYBBIT_TONGJI_SITEID: '42',
        NEXT_PUBLIC_GOOGLE_ID: enabled & 8 ? 'G-TEST123' : ''
      };
      const scripts = renderScripts(variant, env);
      const expected = [
        ...(variant === 'cn' && enabled & 1 ? ['baidu-tongji'] : []),
        ...(variant === 'cn' && enabled & 2 ? ['clarity-tongji'] : []),
        ...(enabled & 4 ? ['rybbit-tongji'] : []),
        ...(enabled & 8
          ? ['https://www.googletagmanager.com/gtag/js?id=G-TEST123', 'gtag-init']
          : [])
      ];
      assert.deepEqual(
        scripts.map((script) => script.id || script.src),
        expected
      );
      for (const script of scripts) {
        const early = ['baidu-tongji', 'clarity-tongji'].includes(script.id);
        assert.equal(script.strategy, early ? 'afterInteractive' : 'lazyOnload');
      }
      const rybbit = scripts.find((script) => script.id === 'rybbit-tongji');
      if (rybbit) {
        assert.equal(rybbit.src, env.NEXT_PUBLIC_RYBBIT_TONGJI);
        assert.equal(rybbit['data-site-id'], '42');
      }
      const google = scripts.find((script) => script.id === 'gtag-init');
      if (google) {
        const window = { location: { pathname: '/price' }, dataLayer: [['existing']] };
        window.window = window;
        vm.runInNewContext(google.children, window);
        assert.equal(window.dataLayer[0][0], 'existing');
        assert.equal(window.dataLayer[1][0], 'js');
        assert.equal(window.dataLayer[2][0], 'config');
        assert.equal(window.dataLayer[2][1], env.NEXT_PUBLIC_GOOGLE_ID);
        assert.equal(window.dataLayer[2][2].page_path, '/price');
      }
    }
  }

  async function renderIntegrations(hostname, unmount = false) {
    const Analytics = () => null;
    const Attribution = () => null;
    const Uet = () => null;
    const state = [];
    let cursor = 0;
    let effect;
    let idle;
    let cancelled = false;
    const context = {
      exports: {},
      window: { location: { hostname } },
      require: (name) => {
        if (name === 'react')
          return {
            useEffect: (callback) => {
              effect = callback;
            },
            useState: (initial) => {
              const index = cursor++;
              if (!(index in state)) state[index] = initial;
              return [
                state[index],
                (value) => {
                  state[index] = typeof value === 'function' ? value(state[index]) : value;
                }
              ];
            }
          };
        if (name === '@/lib/runAfterIdle')
          return {
            runAfterIdle: (callback) => {
              idle = callback;
              return () => {
                cancelled = true;
              };
            }
          };
        if (name === './SiteAnalytics') return { default: Analytics };
        if (name === './LeadAttribution') return { default: Attribution };
        if (name === './UetAnalytics') return { default: Uet };
        return require(name);
      }
    };
    vm.runInNewContext(
      ts.transpileModule(read('src/app/DeferredSiteIntegrations.tsx'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX }
      }).outputText,
      context
    );
    const render = () => {
      cursor = 0;
      return require('react')
        .Children.toArray(context.exports.default().props.children)
        .map((child) =>
          child.type === Analytics
            ? 'analytics'
            : child.type === Attribution
            ? 'attribution'
            : child.type === Uet
            ? 'uet'
            : 'unexpected'
        );
    };
    assert.deepEqual(render(), [], 'Wait for hydration');
    const cleanup = effect();
    if (unmount) cleanup();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(render(), unmount ? [] : ['analytics'], 'Mount analytics before idle');
    idle();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(
      render(),
      unmount ? [] : ['analytics', 'attribution', 'uet'],
      'Mount attribution and UET after idle'
    );
    assert.equal(cancelled, unmount, 'Cancel idle work on unmount');
  }
  for (const hostname of [
    'fastgpt.cn',
    'fastgpt.io',
    'fastgpt-preview-pr-123.example.workers.dev',
    'localhost'
  ]) {
    await renderIntegrations(hostname);
  }
  await renderIntegrations('fastgpt.cn', true);

  for (const file of [
    'nginx-security-headers.conf',
    'nginx-embeddable-security-headers.conf',
    'public/_headers'
  ]) {
    const policies = read(file)
      .split('\n')
      .filter((line) => line.includes('default-src'));
    assert.ok(policies.length > 0, file);
    for (const policy of policies) {
      const connect = policy.match(/connect-src ([^;]+)/)?.[1].split(/\s+/);
      for (const host of ['https://hm.baidu.com', '*.clarity.ms', 'https://c.bing.com', 'https://crm.fastai.site']) {
        assert.ok(connect?.includes(host), `${file}: connect-src must allow ${host}`);
      }
    }
  }
});

test('Bing UET script loads only for configured China deployments', () => {
  const uetCode = ts.transpileModule(read('src/app/UetAnalytics.tsx'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX }
  }).outputText;
  function renderUet(variant, env) {
    const Script = () => null;
    const context = {
      exports: {},
      process: { env },
      require: (name) => {
        if (name === '@/lib/siteRouting') return { currentSiteVariant: variant };
        if (name === 'next/script') return { default: Script };
        return require(name);
      }
    };
    vm.runInNewContext(uetCode, context);
    return context.exports.default();
  }
  assert.equal(renderUet('cn', {}), null, 'Unconfigured deployments render nothing');
  assert.equal(
    renderUet('io', { NEXT_PUBLIC_BING_UET_ID: '4001234' }),
    null,
    'UET must never load off the China site variant'
  );
  const script = renderUet('cn', { NEXT_PUBLIC_BING_UET_ID: ' 4001234 ' }).props;
  assert.equal(script.id, 'bing-uet');
  assert.equal(script.strategy, 'afterInteractive');
  assert.equal(script.src, undefined, 'The UET snippet bootstraps its own bat.js loader');
  assert.match(script.children, /ti: ?"4001234"/, 'The trimmed tag id reaches the snippet');
  assert.match(script.children, /push\('pageLoad'\)/);
});
