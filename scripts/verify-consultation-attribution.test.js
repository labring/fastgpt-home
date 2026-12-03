const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');

function browser(cookieEnabled = false, env = {}) {
  const storage = new Map();
  const cookies = new Map();
  const listeners = {};
  const listenerOptions = {};
  const mocks = {};
  const document = {
    referrer: 'https://www.google.com/',
    documentElement: { lang: 'zh' },
    addEventListener: (name, listener, options) => {
      listeners[name] = listener;
      listenerOptions[name] = options;
    },
    removeEventListener: (name) => delete listeners[name]
  };
  Object.defineProperty(document, 'cookie', {
    get: () => [...cookies].map(([key, value]) => `${key}=${value}`).join('; '),
    set: (value) => {
      if (!cookieEnabled) return;
      const [pair] = value.split(';');
      const index = pair.indexOf('=');
      const key = pair.slice(0, index);
      if (/max-age=0(?:;|$)/i.test(value)) cookies.delete(key);
      else cookies.set(key, pair.slice(index + 1));
    }
  });
  const window = {
    location: new URL('https://fastgpt.cn/customers?utm_source=google&utm_medium=cpc'),
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: (key) => storage.delete(key)
    }
  };
  class Element {
    constructor(href) {
      this.href = href;
      this.attributes = new Map([['href', href]]);
    }
    closest() {
      return this;
    }
    getAttribute(name) {
      return this.attributes.get(name) ?? null;
    }
    setAttribute(name, value) {
      const normalized = String(value);
      this.attributes.set(name, normalized);
      if (name === 'href') this.href = normalized;
    }
  }
  const context = vm.createContext({
    window,
    document,
    Element,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    process: { env: { NEXT_PUBLIC_SITE_VARIANT: 'cn', ...env } },
    console,
    setTimeout,
    clearTimeout,
    btoa,
    atob,
    structuredClone
  });
  const cache = new Map();
  function load(file) {
    const absolute = path.resolve(root, file);
    const resolved = ['', '.ts', '.tsx', '.mjs', '.json']
      .map((ext) => absolute + ext)
      .find((candidate) => fs.existsSync(candidate));
    assert(resolved, `Cannot resolve ${file}`);
    if (cache.has(resolved)) return cache.get(resolved).exports;
    if (resolved.endsWith('.json')) return JSON.parse(fs.readFileSync(resolved, 'utf8'));
    const module = { exports: {} };
    cache.set(resolved, module);
    const output = ts.transpileModule(fs.readFileSync(resolved, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
        jsx: ts.JsxEmit.ReactJSX
      },
      fileName: resolved.replace(/\.mjs$/, '.ts')
    }).outputText;
    const localRequire = (name) => {
      if (Object.hasOwn(mocks, name)) return mocks[name];
      if (name === 'server-only') return {};
      if (name.startsWith('@/')) return load(`src/${name.slice(2)}`);
      if (name.startsWith('@customers/')) return load(`src/customers/${name.slice(11)}`);
      if (name.startsWith('.')) return load(path.resolve(path.dirname(resolved), name));
      return require(name);
    };
    vm.runInContext(`(function(require,module,exports){${output}\n})`, context, {
      filename: resolved
    })(localRequire, module, module.exports);
    return module.exports;
  }
  return { window, document, load, context, listeners, listenerOptions, mocks, Element };
}

function openDialog(env, props) {
  const updates = [];
  env.mocks.react = {
    lazy: (loader) => loader,
    Suspense: 'Suspense',
    useEffect: (callback) => callback(),
    useRef: (value) => ({ current: value }),
    useState: (value) => [value, (next) => updates.push(next)]
  };
  env.mocks['next/navigation'] = {
    useParams: () => ({}),
    usePathname: () => '/customers'
  };
  env.load('src/components/consultation/ConsultationDialog.tsx').default();
  const trigger = new env.Element(props.href);
  trigger.dataset = { rybbitPropSource: props['data-rybbit-prop-source'] };
  trigger.closest = (selector) =>
    selector === 'a[data-consultation-trigger="true"]' &&
    props['data-consultation-trigger'] === 'true'
      ? trigger
      : null;
  function click(modifiers = {}) {
    let prevented = false;
    updates.length = 0;
    env.listeners.click({
      target: trigger,
      button: 0,
      defaultPrevented: false,
      ...modifiers,
      preventDefault: () => {
        prevented = true;
      }
    });
    return { prevented, updates: [...updates] };
  }
  return click;
}

function renderForm(env, props = {}, initialValues = {}) {
  const state = [];
  let cursor = 0;
  const formRef = { current: { reportValidity: () => true } };
  env.mocks.react = {
    useEffect: () => {},
    useRef: () => formRef,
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
  const Form = env.load('src/components/contact/ContactForm.tsx').default;
  const render = () => {
    cursor = 0;
    return Form({ locale: 'zh', ...props });
  };
  function fields(node) {
    if (!node || typeof node !== 'object') return [];
    return [node, ...[node.props?.children].flat(Infinity).flatMap(fields)];
  }
  for (const { type, props: field } of fields(render())) {
    if (type === 'input' && field.type === 'text') {
      field.onChange({
        target: {
          value:
            field.name in initialValues
              ? initialValues[field.name]
              : field.name === 'phone'
              ? 'test@example.test'
              : 'Example'
        }
      });
    } else if (type === 'input' && field.type === 'radio') field.onChange();
    else if (field?.options) field.onChange(field.name, field.options[0]);
  }
  return { render, submit: () => render().props.onSubmit({ preventDefault() {} }) };
}

function flushBackgroundWork() {
  return new Promise((resolve) => setImmediate(resolve));
}

function findElement(node, type) {
  if (!node || typeof node !== 'object') return undefined;
  if (node.type === type) return node;
  for (const child of [node.props?.children].flat(Infinity)) {
    const match = findElement(child, type);
    if (match) return match;
  }
}

test('CRM-disabled Preview retains its form, explanation, disabled submit, and zero requests', async () => {
  const env = browser(false, { NEXT_PUBLIC_SITE_VARIANT: 'preview', NEXT_PUBLIC_CRM_API_URL: '' });
  const requests = [];
  env.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (...args) => requests.push(args)
  };
  const form = renderForm(env);
  const rendered = form.render();
  assert.equal(rendered.type, 'form');
  assert.match(JSON.stringify(rendered), /data-crm-preview/);
  assert.match(JSON.stringify(rendered), /预览/);
  assert.equal(findElement(rendered, 'button').props.disabled, true);
  await form.submit();
  await flushBackgroundWork();
  assert.equal(requests.length, 0);
});

test('production variants retain the CRM configuration error', () => {
  for (const variant of ['cn', 'io']) {
    const env = browser(false, { NEXT_PUBLIC_SITE_VARIANT: variant, NEXT_PUBLIC_CRM_API_URL: '' });
    const rendered = renderForm(env).render();
    assert.equal(rendered.props.role, 'alert');
    assert.equal(rendered.props['data-crm-config-error'], true);
    assert.equal(findElement(rendered, 'form'), undefined);
  }
});

test('configured Preview submits intercepted attribution and recovers after CRM failure', async () => {
  const env = browser(false, {
    NEXT_PUBLIC_SITE_VARIANT: 'preview', NEXT_PUBLIC_CRM_API_URL: 'https://crm-preview.invalid'
  });
  let succeed = false;
  const requests = [];
  env.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url, options) => {
      if (url.endsWith('/contacts/submit')) requests.push({ url, body: JSON.parse(options.body) });
      return { ok: succeed, status: succeed ? 200 : 500, json: async () => ({ submission_id: 'test' }) };
    }
  };
  const form = renderForm(env);
  assert.equal(findElement(form.render(), 'button').props.disabled, false);
  await form.submit();
  assert.equal(form.render().type, 'form');
  assert.equal(findElement(form.render(), 'button').props.disabled, false);
  succeed = true;
  await form.submit();
  assert.equal(form.render().props.role, 'status');
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, 'https://crm-preview.invalid/contacts/submit');
  assert(requests[1].body.visitor_id);
  assert.equal(requests[1].body.visitor_id, requests[0].body.visitor_id);
});

test('consultation locale and snapshot props flow from dialog through content to ContactForm', () => {
  const capture = {
    source: '案例详情-顶部商务咨询',
    entryPageUrl: '案例详情-顶部商务咨询｜https://fastgpt.cn/customers'
  };
  const dialogEnv = browser(false, { NEXT_PUBLIC_SITE_VARIANT: 'preview' });
  const dialogState = [];
  let dialogCursor = 0;
  const ContentStub = () => null;
  dialogEnv.mocks.react = {
    lazy: () => ContentStub,
    Suspense: 'Suspense',
    useEffect: (callback) => callback(),
    useRef: (value) => ({ current: value }),
    useState: (initial) => {
      const index = dialogCursor++;
      if (!(index in dialogState)) dialogState[index] = initial;
      return [dialogState[index], (next) => {
        dialogState[index] = typeof next === 'function' ? next(dialogState[index]) : next;
      }];
    }
  };
  dialogEnv.mocks['next/navigation'] = {
    useParams: () => ({}),
    usePathname: () => '/customers'
  };
  const Dialog = dialogEnv.load('src/components/consultation/ConsultationDialog.tsx').default;
  Dialog();
  const trigger = new dialogEnv.Element('/zh/contact?source=customers');
  trigger.dataset = { rybbitPropSource: 'customers_hero' };
  trigger.closest = () => trigger;
  dialogEnv.listeners.click({
    target: trigger,
    button: 0,
    preventDefault() {},
    defaultPrevented: false
  });
  dialogCursor = 0;
  const contentElement = findElement(Dialog(), ContentStub);
  assert.equal(contentElement?.props.locale, 'zh');
  assert.equal(contentElement?.props.rybbitConsultCapture?.source, capture.source);
  assert.equal(contentElement?.props.rybbitConsultCapture?.entryPageUrl, capture.entryPageUrl);

  const contentEnv = browser();
  const ContactFormStub = () => null;
  const copy = { badge: '', title: '', description: '', benefits: [], footer: '' };
  let contentStateCursor = 0;
  contentEnv.mocks.react = {
    useEffect: () => {},
    useState: () => [contentStateCursor++ === 0 ? false : copy, () => {}]
  };
  contentEnv.mocks['@/components/contact/ContactForm'] = ContactFormStub;
  contentEnv.mocks['@/components/contact/contactCopy'] = { getContactCopy: () => ({ close: '' }) };
  contentEnv.mocks['@/lib/locales'] = {
    localeDirections: { zh: 'ltr' },
    normalizeLocale: (locale) => locale
  };
  contentEnv.mocks['@/components/ui/dialog'] = {
    Dialog: 'Dialog',
    DialogContent: 'DialogContent',
    DialogDescription: 'DialogDescription',
    DialogHeader: 'DialogHeader',
    DialogTitle: 'DialogTitle'
  };
  contentEnv.mocks['lucide-react'] = {
    Clock3: 'Clock3', Network: 'Network', ShieldCheck: 'ShieldCheck', Sparkles: 'Sparkles'
  };
  const Content = contentEnv.load('src/components/consultation/ConsultationDialogContent.tsx').default;
  const formElement = findElement(
    Content({
      locale: contentElement.props.locale,
      submissionSource: 'customers',
      rybbitConsultCapture: capture,
      triggerRef: { current: null },
      onClose() {}
    }),
    ContactFormStub
  );
  assert.equal(formElement?.props.rybbitConsultCapture?.source, capture.source);
  assert.equal(formElement?.props.rybbitConsultCapture?.entryPageUrl, capture.entryPageUrl);
  assert.equal(formElement?.props.locale, 'zh');

  for (const [href, expected] of [['/zh-hant/contact', 'zh-hant'], ['/contact', 'en']]) {
    trigger.href = href;
    dialogEnv.listeners.click({ target: trigger, button: 0, preventDefault() {} });
    dialogCursor = 0;
    assert.equal(findElement(Dialog(), ContentStub)?.props.locale, expected);
  }
});

const sources = [
  'home_hero',
  'home_bottom',
  'navbar_poc',
  'customers_hero',
  'customers_sidebar',
  'customers_bottom',
  'empty_state'
];

const sourceConfigurations = [
  undefined,
  '',
  '   ',
  'partner-cases',
  ' 合作 & partners+ ',
  'x'.repeat(160)
];

for (const configuredSource of sourceConfigurations) {
  test(`configured consultation source stays consistent: ${JSON.stringify(
    configuredSource
  )}`, async () => {
    const env = browser(false, {
      NEXT_PUBLIC_CUSTOMERS_SOURCE: configuredSource,
      NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test'
    });
    const expected = (configuredSource?.trim() || 'customers').slice(0, 128);
    const { getConsultationLinkProps } = env.load('src/customers/lib/consultation.ts');
    for (const source of sources) {
      const props = getConsultationLinkProps({
        source,
        solutionId: 42,
        solutionTitle: 'Example',
        solutionSlug: 'example-case'
      });
      const url = new URL(props.href, env.window.location.origin);
      assert.equal(url.pathname, '/contact');
      assert.deepEqual([...url.searchParams], [['source', expected]]);
      assert.equal(props['data-consultation-trigger'], 'true');
      assert.equal(props['data-rybbit-prop-source'], source);
      assert.equal(props['data-rybbit-prop-solution_id'], '42');
      assert.equal(props['data-rybbit-prop-solution_slug'], 'example-case');
    }
    const props = getConsultationLinkProps({ source: 'customers_hero' });
    const {
      prevented,
      updates: [capture, submissionSource, opened]
    } = openDialog(env, props)();
    assert.equal(prevented, true);
    assert.equal(opened, true);
    const requests = [];
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async (url, options) => {
        if (url.endsWith('/contacts/submit')) requests.push(JSON.parse(options.body));
        return { ok: true, json: async () => ({ submission_id: 'test-id' }) };
      }
    };
    await renderForm(env, { submissionSource, rybbitConsultCapture: capture }).submit();
    assert.equal(requests.length, 1);
    assert.equal(requests[0].source, expected);
    env.window.location = new URL(props.href, env.window.location.origin);
    assert.equal(env.load('src/lib/leadAttribution.ts').getSubmissionSource(), expected);
  });
}

test('landing sources survive dialog submission without replacing conversion context', async () => {
  for (const [surfaceSource, entrySource, entryLabel] of [
    [undefined, 'content_article_body_consult', '内容正文-商务咨询'],
    ['home-cn', 'tech_article_sidebar_consult', '技术文章-侧栏商务咨询'],
    ['customers', 'guide_article_sidebar_consult', '指南文章-侧栏商务咨询'],
    ['home-io', 'faq_detail_sidebar_consult', 'FAQ详情-侧栏商务咨询']
  ]) {
    const env = browser(false, {
      NEXT_PUBLIC_ATTRIBUTION_SOURCE: 'home-cn',
      NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test'
    });
    const sdk = env.load('src/lib/leadAttribution.ts');
    for (const [query, expected] of [
      ['', surfaceSource || 'home-cn'],
      ['?source=', surfaceSource || 'home-cn'],
      ['?source=%20%20', surfaceSource || 'home-cn'],
      ['?utm_source=google', surfaceSource || 'home-cn'],
      ['?source=%20partner%20', 'partner'],
      [`?source=${'x'.repeat(200)}`, 'x'.repeat(128)]
    ]) {
      env.window.location = new URL(`https://fastgpt.cn/customers${query}`);
      assert.equal(sdk.getSubmissionSource(surfaceSource), expected);
    }
    env.window.location = new URL('https://fastgpt.cn/customers');
    assert.equal(sdk.getSubmissionSource(' customers '), 'customers');
    assert.equal(sdk.getSubmissionSource(' '), 'home-cn');
    assert.equal(sdk.getSubmissionSource('x'.repeat(200)), 'x'.repeat(128));
    delete env.context.window;
    assert.equal(sdk.getSubmissionSource(surfaceSource), surfaceSource || 'home-cn');
    env.context.window = env.window;
    env.window.location = new URL('https://fastgpt.cn/customers?source=partner');

    const requests = [];
    const events = [];
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async (url, options) => {
        if (url.endsWith('/contacts/submit')) requests.push(JSON.parse(options.body));
        return { ok: true, json: async () => ({ submission_id: 'partner-test' }) };
      }
    };
    env.window.rybbit = { event: (name, props) => events.push({ name, ...props }) };
    const capture = env.load('src/lib/rybbitConversion.ts').createRybbitConsultCapture(entrySource);
    await renderForm(env, {
      submissionSource: surfaceSource,
      rybbitConsultCapture: capture
    }).submit();
    await flushBackgroundWork();
    assert.equal(requests.length, 1);
    assert.equal(requests[0].source, 'partner');
    assert.equal(events.length, 1);
    assert.equal(events[0].name, 'business_consult_submit_success');
    assert.equal(events[0].source, entryLabel);
    assert.equal(events[0].crm_visitor_id, requests[0].visitor_id);
  }
});

test('independent forms keep their clicked context across overlapping submissions', async () => {
  const forms = [];
  const captures = [
    [
      'home_hero_consult',
      'https://fastgpt.cn/?utm_source=google#top',
      '首页-Banner商务咨询',
      'https://fastgpt.cn/'
    ],
    [
      'price_cloud_custom',
      'https://fastgpt.cn/price?private=value#plans',
      '价格页-云服务定制版商务咨询',
      'https://fastgpt.cn/price'
    ]
  ];
  let sharedStorage;
  for (const [source, url, label, page] of captures) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    if (sharedStorage) env.window.localStorage = sharedStorage;
    else sharedStorage = env.window.localStorage;
    env.window.location = new URL(url);
    const capture = env.load('src/lib/rybbitConversion.ts').createRybbitConsultCapture(source);
    let finish;
    const events = [];
    let successes = 0;
    env.window.rybbit = {
      event: (name, props) => events.push({ name, ...JSON.parse(JSON.stringify(props)) })
    };
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: (url) =>
        url.endsWith('/contacts/submit')
          ? new Promise((resolve) => {
              finish = resolve;
            })
          : Promise.resolve({ ok: true })
    };
    const form = renderForm(env, {
      submissionSource: 'business',
      rybbitConsultCapture: capture,
      onSuccess: () => {
        successes++;
      }
    });
    const pending = form.submit();
    forms.push(async () => {
      finish({ ok: true, json: async () => ({ submission_id: source }) });
      await pending;
      await flushBackgroundWork();
      assert.equal(successes, 1);
      assert.equal(form.render().props.role, 'status');
      assert.equal(events.length, 1);
      assert.equal(events[0].name, 'business_consult_submit_success');
      assert.equal(events[0].submission_id, source);
      assert.equal(events[0].crm_visitor_id, env.load('src/lib/leadAttribution.ts').getVisitorId());
      assert.equal(events[0].source, label);
      assert.equal(events[0].page_url, page);
      assert.equal(events[0].entry_page_url, `${label}｜${page}`);
    });
  }
  await forms[1]();
  await forms[0]();
  assert.equal(sharedStorage.getItem('fastgpt_rybbit_consult_source'), null);
  assert.equal(sharedStorage.getItem('fastgpt_rybbit_consult_page_url'), null);
});

test('direct forms retain fallbacks and CRM success when analytics fail', async () => {
  for (const scenario of ['missing', 'empty', 'sdk-error', 'json-error', 'no-id']) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    env.window.location = new URL('https://fastgpt.cn/contact?source=direct-business#form');
    env.window.localStorage.setItem('fastgpt_rybbit_consult_source', 'stale-source');
    const events = [];
    env.window.rybbit = {
      event: (_name, props) => {
        if (scenario === 'sdk-error') throw new Error('SDK failed');
        events.push(JSON.parse(JSON.stringify(props)));
      }
    };
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async () => ({
        ok: true,
        json: async () => {
          if (scenario === 'json-error') throw new Error('Invalid analytics response');
          return scenario === 'no-id' ? {} : { submission_id: 'test-id' };
        }
      })
    };
    let successes = 0;
    const form = renderForm(env, {
      rybbitConsultCapture: scenario === 'empty' ? { source: '', entryPageUrl: '' } : undefined,
      onSuccess: () => {
        successes++;
      }
    });
    await form.submit();
    await flushBackgroundWork();
    assert.equal(successes, 1, scenario);
    assert.equal(form.render().props.role, 'status', scenario);
    assert.equal(events.length, ['missing', 'empty'].includes(scenario) ? 1 : 0, scenario);
    if (events.length) {
      assert.equal(events[0].source, 'direct-business');
      assert.equal(events[0].page_url, 'https://fastgpt.cn/contact');
      assert.equal(events[0].entry_page_url, 'https://fastgpt.cn/contact');
    }
  }
});

test('CRM success does not wait for a pending analytics response body', async () => {
  const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  env.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async () => ({
      ok: true,
      json: () => new Promise(() => {})
    })
  };
  let successes = 0;
  const form = renderForm(env, {
    onSuccess: () => {
      successes++;
    }
  });

  const result = await Promise.race([
    form.submit().then(() => 'submitted'),
    new Promise((resolve) => setTimeout(() => resolve('timed-out'), 50))
  ]);

  assert.equal(result, 'submitted');
  assert.equal(successes, 1);
  assert.equal(form.render().props.role, 'status');
});

test('CRM error does not wait for a pending response body before allowing retry', async () => {
  const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  env.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async () => ({
      ok: false,
      status: 500,
      json: () => new Promise(() => {})
    })
  };
  const form = renderForm(env);

  const result = await Promise.race([
    form.submit().then(() => 'settled'),
    new Promise((resolve) => setTimeout(() => resolve('timed-out'), 50))
  ]);

  assert.equal(result, 'settled');
  assert.equal(form.render().type, 'form');
});

for (const cookieEnabled of [false, true]) {
  test(`paid entry survives client navigation and submission (cookies: ${cookieEnabled})`, () => {
    const { load, window } = browser(cookieEnabled);
    const sdk = load('src/lib/leadAttribution.ts');
    sdk.trackVisit();
    const before = sdk.getAttributionPayload();
    assert.equal(before.last_touch_channel, 'paid_search · google');
    window.location = new URL('/customers/category/example-case', window.location.origin);
    const { getConsultationLinkProps } = load('src/customers/lib/consultation.ts');
    const { href } = getConsultationLinkProps({ source: 'customers_hero' });
    // Next Link navigates with the component href; document.referrer stays unchanged.
    window.location = new URL(href, window.location.origin);
    sdk.trackVisit();
    sdk.trackVisit(); // Anonymous reporting also tracks after ContactForm does.
    const after = sdk.getAttributionPayload();
    assert.equal(after.first_touch_channel, before.first_touch_channel);
    assert.equal(after.last_touch_channel, before.last_touch_channel);
    assert.equal(after.visitor_id, before.visitor_id);
    assert.equal(sdk.getSubmissionSource(), 'customers');
    assert.equal(
      sdk.getAttributionStorageStatus().status,
      cookieEnabled ? 'cookie' : 'localStorage-fallback'
    );
    window.location = new URL('/contact?utm_source=bing&utm_medium=cpc', window.location.origin);
    sdk.trackVisit();
    assert.equal(sdk.getAttributionPayload().last_touch_channel, 'paid_search · bing');
    assert.equal(sdk.getAttributionPayload().first_touch_channel, before.first_touch_channel);
  });
}

test('same-document navigation does not reapply the entry referrer', () => {
  const { load, window } = browser();
  const sdk = load('src/lib/leadAttribution.ts');
  sdk.trackVisit();
  window.location = new URL('/contact?source=customers', window.location.origin);
  sdk.trackVisit();
  assert.equal(sdk.getAttributionPayload().last_touch_channel, 'paid_search · google');
});

test('a fresh document still classifies external referrers', () => {
  const { load, window } = browser();
  window.location = new URL('https://fastgpt.cn/contact');
  const sdk = load('src/lib/leadAttribution.ts');
  sdk.trackVisit();
  assert.equal(sdk.getAttributionPayload().last_touch_channel, 'organic_search · Google');
});

test('native contact navigation prefers landing source and retains bounded CTA defaults', () => {
  const env = browser();
  const script = env.load('src/lib/contactLinkAttribution.ts').contactLinkAttributionScript;
  vm.runInContext(script, env.context);
  assert.equal(env.listenerOptions.pointerdown, true);
  assert.equal(env.listenerOptions.click, true);
  const anchor = new env.Element('/contact?source=customers&utm_source=stale#form');
  for (const [query, expectedSource, expectedUtm] of [
    ['', 'customers', null],
    ['?source=partner&utm_source=google&utm_medium=cpc&email=private', 'partner', 'google'],
    ['', 'customers', null],
    ['?source=second-partner', 'second-partner', null],
    ['?source=', 'customers', null],
    ['?source=partner', 'partner', null],
    ['?source=%20%20', 'customers', null]
  ]) {
    env.window.location = new URL(`https://fastgpt.cn/customers${query}`);
    for (const event of ['pointerdown', 'click']) {
      env.listeners[event]({ target: anchor });
      const url = new URL(anchor.href, env.window.location.origin);
      assert.equal(url.searchParams.get('source'), expectedSource);
      assert.equal(url.searchParams.get('utm_source'), expectedUtm);
      assert.equal(url.searchParams.has('email'), false);
      assert.equal(url.hash, '#form');
      assert.equal(
        url.searchParams.get('source'),
        env.load('src/lib/leadAttribution.ts').getSubmissionSource('customers')
      );
    }
  }
  env.window.location = new URL('https://fastgpt.cn/customers');
  anchor.setAttribute('href', `/contact?source=${'x'.repeat(200)}`);
  env.listeners.click({ target: anchor });
  assert.equal(
    new URL(anchor.href, env.window.location.origin).searchParams.get('source').length,
    128
  );
});

test('reused contact links retain empty defaults and accept component href updates', () => {
  for (const initialHref of [
    '/contact#form',
    '/contact?source=#form',
    '/contact?source=%20#form'
  ]) {
    const env = browser();
    vm.runInContext(
      env.load('src/lib/contactLinkAttribution.ts').contactLinkAttributionScript,
      env.context
    );
    const anchor = new env.Element(initialHref);
    for (const [query, expected] of [
      ['?source=partner', 'partner'],
      ['', null],
      ['?source=another-partner', 'another-partner'],
      ['?source=%20', null]
    ]) {
      env.window.location = new URL(`https://fastgpt.cn/customers${query}`);
      env.listeners.click({ target: anchor });
      const url = new URL(anchor.href, env.window.location.origin);
      assert.equal(url.searchParams.get('source'), expected);
      assert.equal(url.hash, '#form');
    }
    for (const [href, expected] of [
      ['/contact?source=campaign#updated', 'campaign'],
      ['/contact#updated', null]
    ]) {
      anchor.setAttribute('href', href);
      env.listeners.pointerdown({ target: anchor });
      env.listeners.click({ target: anchor });
      const url = new URL(anchor.href, env.window.location.origin);
      assert.equal(url.searchParams.get('source'), expected);
      assert.equal(url.hash, '#updated');
    }
  }
});

test('contact URL helpers forward only bounded attribution to localized destinations', () => {
  const env = browser();
  const { getContactUrl } = env.load('src/lib/contact.ts');
  const query = `?source=${'x'.repeat(200)}&utm_source=google&click_id=abc123&email=private`;
  for (const [locale, expectedPath] of [
    ['zh', '/contact'],
    ['zh-hant', '/zh-hant/contact'],
    ['ja', '/en/contact']
  ]) {
    const url = new URL(getContactUrl(locale, query), env.window.location.origin);
    assert.equal(url.pathname, expectedPath);
    assert.deepEqual(
      [...url.searchParams],
      [
        ['source', 'x'.repeat(128)],
        ['utm_source', 'google'],
        ['click_id', 'abc123']
      ]
    );
  }
});

test('consultation dialog intercepts normal clicks and preserves native link gestures', () => {
  const env = browser();
  const props = env
    .load('src/customers/lib/consultation.ts')
    .getConsultationLinkProps({ source: 'customers_hero' });
  const click = openDialog(env, props);
  assert.equal(env.listenerOptions.click, true);
  const { prevented, updates } = click();
  assert.equal(prevented, true);
  assert.equal(updates[0].source, '案例详情-顶部商务咨询');
  assert.equal(updates[0].entryPageUrl, '案例详情-顶部商务咨询｜https://fastgpt.cn/customers');
  assert.equal(updates[1], 'customers');
  assert.equal(updates[2], true);
  for (const modifier of [
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { altKey: true },
    { button: 1 },
    { defaultPrevented: true }
  ]) {
    assert.deepEqual(click(modifier), { prevented: false, updates: [] });
  }
});

function collectNodes(node) {
  if (!node || typeof node !== 'object') return [];
  return [node, ...[node.props?.children].flat(Infinity).flatMap(collectNodes)];
}

test('isValidContact matches CRM validation for domestic, international, landline, fullwidth, and email values', () => {
  const env = browser();
  const { isValidContact } = env.load('src/lib/contactSubmission.ts');
  for (const valid of [
    '13800138000',
    '+86 138-0013-8000',
    '＋86 138－0013－8000',
    '0086 138 0013 8000',
    '+852 9123 4567',
    '+1 (415) 555-0199',
    '021-88881234',
    '0755-88881234',
    '（010）66668888',
    '400-800-1234',
    'sales@example.com'
  ]) {
    assert.equal(isValidContact(valid), true, `expected valid: ${valid}`);
  }
  for (const invalid of [
    '',
    '   ',
    'bad',
    '123456',
    '0000000000',
    '010-12345',
    'sales@example',
    '@example.com'
  ]) {
    assert.equal(isValidContact(invalid), false, `expected invalid: ${invalid}`);
  }
});

test('ContactForm accepts landlines and fullwidth international phone numbers on submit', async () => {
  for (const phone of ['021-88881234', '＋86 138－0013－8000']) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    const requests = [];
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async (url, options) => {
        if (url.endsWith('/contacts/submit')) requests.push(JSON.parse(options.body));
        return { ok: true, status: 201, json: async () => ({ submission_id: 'sub-1' }) };
      }
    };
    const form = renderForm(env, {}, { phone });
    await form.submit();
    assert.equal(requests.length, 1, phone);
    assert.equal(requests[0].phone, phone);
    assert.equal(form.render().props.role, 'status', phone);
  }
});

test('ContactForm surfaces zh CRM 429 and 422 details and highlights phone errors', async () => {
  {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async () => ({
        ok: false,
        status: 429,
        json: async () => ({ detail: '24 小时内最多提交 5 次咨询，请稍后再试' })
      })
    };
    const form = renderForm(env);
    await form.submit();
    const nodes = collectNodes(form.render());
    const alert = nodes.find((node) => node.type === 'div' && node.props?.role === 'alert');
    assert.match(JSON.stringify(alert), /24 小时内最多提交 5 次咨询，请稍后再试/);
    const phoneInput = nodes.find((node) => node.type === 'input' && node.props?.name === 'phone');
    assert.equal(phoneInput.props['aria-invalid'], false);
  }

  for (const detail of [
    '请输入有效的手机号或邮箱',
    [{ loc: ['body', 'phone'], msg: 'invalid phone' }]
  ]) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async () => ({
        ok: false,
        status: 422,
        json: async () => ({ detail })
      })
    };
    const form = renderForm(env);
    await form.submit();
    const nodes = collectNodes(form.render());
    const alert = nodes.find((node) => node.type === 'div' && node.props?.role === 'alert');
    assert.match(JSON.stringify(alert), /请输入有效的手机号或邮箱/);
    const phoneInput = nodes.find((node) => node.type === 'input' && node.props?.name === 'phone');
    assert.equal(phoneInput.props['aria-invalid'], true);
  }
});

test('ContactForm localizes CRM 422 and 429 errors for non-zh locales without leaking Chinese detail', async () => {
  for (const [status, detail, expectedPattern, expectPhoneInvalid] of [
    [429, '24 小时内最多提交 5 次咨询，请稍后再试', /Too many submissions/i, false],
    [422, '请输入有效的手机号或邮箱', /valid phone number or email/i, true]
  ]) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async () => ({
        ok: false,
        status,
        json: async () => ({ detail })
      })
    };
    const form = renderForm(env, { locale: 'en' });
    await form.submit();
    const nodes = collectNodes(form.render());
    const alertText = JSON.stringify(
      nodes.find((node) => node.type === 'div' && node.props?.role === 'alert')
    );
    assert.match(alertText, expectedPattern);
    assert.doesNotMatch(alertText, /[\u4e00-\u9fff]/);
    const phoneInput = nodes.find((node) => node.type === 'input' && node.props?.name === 'phone');
    assert.equal(phoneInput.props['aria-invalid'], expectPhoneInvalid);
  }
});

test('resolveCrmSubmitError bounds hanging 422 and 429 error body reads', async () => {
  const env = browser();
  const { resolveCrmSubmitError } = env.load('src/lib/contactSubmission.ts');
  const outcome = await Promise.race([
    resolveCrmSubmitError(
      { status: 429, json: () => new Promise(() => {}) },
      {
        locale: 'zh',
        genericError: 'generic',
        rateLimitError: 'rate-limit',
        phoneError: 'phone',
        bodyTimeoutMs: 20
      }
    ),
    new Promise((resolve) => setTimeout(() => resolve('timed-out'), 100))
  ]);
  assert.notEqual(outcome, 'timed-out');
  assert.equal(outcome.message, 'rate-limit');
  assert.equal(outcome.invalidPhone, false);
});

test('SelectField preserves Safari option clicks, dialog blur targets, trigger toggle, and outside validation', async () => {
  const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  const docListeners = new Map();
  const winListeners = new Map();
  const addListener = (store) => (type, listener) => {
    if (!store.has(type)) store.set(type, new Set());
    store.get(type).add(listener);
  };
  const removeListener = (store) => (type, listener) => {
    store.get(type)?.delete(listener);
  };
  const dispatch = (store, type, event = {}) => {
    for (const listener of [...(store.get(type) ?? [])]) listener(event);
  };

  env.document.addEventListener = addListener(docListeners);
  env.document.removeEventListener = removeListener(docListeners);
  env.window.addEventListener = addListener(winListeners);
  env.window.removeEventListener = removeListener(winListeners);
  env.context.requestAnimationFrame = (callback) => callback();

  // Extract SelectField component from ContactForm's rendered tree.
  const extractState = [];
  let extractCursor = 0;
  env.mocks.react = {
    useEffect: () => {},
    useRef: (initial) => ({ current: initial }),
    useState: (initial) => {
      const index = extractCursor++;
      if (!(index in extractState)) extractState[index] = initial;
      return [extractState[index], () => {}];
    }
  };
  const ContactForm = env.load('src/components/contact/ContactForm.tsx').default;
  const formTree = ContactForm({ locale: 'zh' });
  const selectElement = collectNodes(formTree).find(
    (node) => typeof node.type === 'function' && node.props?.name === 'consultationTopic'
  );
  assert(selectElement, 'Expected SelectField element for consultationTopic');
  const SelectField = selectElement.type;
  const copy = env.load('src/components/contact/contactCopy.ts').getContactCopy('zh');

  function mountSelectField() {
    const states = [];
    const refs = [];
    const effects = [];
    let stateCursor = 0;
    let refCursor = 0;
    let effectCursor = 0;
    const changes = [];
    let blurCount = 0;
    let value = '';
    const insideNodes = new Set();
    const triggerNode = { id: 'trigger', focused: 0, focus() { this.focused++; } };
    const optionNodes = [];
    const containerNode = {
      contains(node) {
        return node === containerNode || insideNodes.has(node);
      }
    };
    insideNodes.add(triggerNode);
    const dialogAncestorNode = { role: 'dialog' };
    const outsideNode = { id: 'outside' };

    env.mocks.react.useState = (initial) => {
      const index = stateCursor++;
      if (!(index in states)) states[index] = initial;
      return [
        states[index],
        (next) => {
          states[index] = typeof next === 'function' ? next(states[index]) : next;
        }
      ];
    };
    env.mocks.react.useRef = (initial) => {
      const index = refCursor++;
      if (!(index in refs)) refs[index] = { current: initial };
      return refs[index];
    };
    env.mocks.react.useEffect = (callback, deps) => {
      const index = effectCursor++;
      const prev = effects[index];
      const changed =
        !prev ||
        !deps ||
        !prev.deps ||
        deps.length !== prev.deps.length ||
        deps.some((dep, i) => !Object.is(dep, prev.deps[i]));
      if (changed) {
        effects[index] = { deps, cleanup: prev?.cleanup, pending: callback };
      }
    };

    function render() {
      stateCursor = 0;
      refCursor = 0;
      effectCursor = 0;
      const tree = SelectField({
        label: copy.fields.consultationTopic,
        name: 'consultationTopic',
        value,
        options: ['私有化部署', 'SaaS 版', '渠道合作', '其他'],
        placeholder: copy.selectPlaceholder,
        copy,
        required: true,
        onChange: (field, nextValue) => {
          value = nextValue;
          changes.push([field, nextValue]);
        },
        onBlur: () => {
          blurCount++;
        }
      });
      // Wire refs for container, trigger button, and rendered option buttons.
      if (tree.props?.ref && typeof tree.props.ref === 'object') {
        tree.props.ref.current = containerNode;
      }
      const nodes = collectNodes(tree);
      const trigger = nodes.find((node) => node.type === 'button' && node.props?.id === 'consultationTopic-button');
      if (trigger?.props?.ref && typeof trigger.props.ref === 'object') {
        trigger.props.ref.current = triggerNode;
      }
      const options = nodes.filter((node) => node.type === 'button' && node.props?.role === 'option');
      options.forEach((option, index) => {
        if (!optionNodes[index]) {
          optionNodes[index] = { index, focused: 0, focus() { this.focused++; } };
          insideNodes.add(optionNodes[index]);
        }
        if (typeof option.props?.ref === 'function') option.props.ref(optionNodes[index]);
      });
      for (const effect of effects) {
        if (effect?.pending) {
          effect.cleanup?.();
          const run = effect.pending;
          effect.pending = null;
          effect.cleanup = run() || undefined;
        }
      }
      return { tree, trigger, options };
    }

    function unmount() {
      for (const effect of effects) effect?.cleanup?.();
    }

    return {
      render,
      unmount,
      containerNode,
      dialogAncestorNode,
      outsideNode,
      get changes() { return changes; },
      get blurCount() { return blurCount; },
      get value() { return value; }
    };
  }

  // 1 & 2. Safari mouse click on an option must succeed even when Safari fires
  // focusout with relatedTarget=null (standalone page) or relatedTarget=dialog (Radix Dialog).
  for (const [label, relatedTargetKey] of [
    ['standalone page (relatedTarget=null)', null],
    ['ConsultationDialog (relatedTarget=dialog ancestor)', 'dialog']
  ]) {
    const field = mountSelectField();
    try {
      let view = field.render();
      view.trigger.props.onClick();
      view = field.render();
      assert.equal(view.trigger.props['aria-expanded'], true, label);
      assert.equal(view.options.length, 4, label);

      // Safari sequence: pointerdown -> mousedown -> focusout -> pointerup -> click
      view.tree.props.onPointerDownCapture?.();
      view.tree.props.onMouseDownCapture?.();
      let mouseDownPrevented = false;
      view.options[1].props.onMouseDown?.({
        preventDefault() {
          mouseDownPrevented = true;
        }
      });
      assert.equal(mouseDownPrevented, true, `${label}: option mousedown should preventDefault`);

      const relatedTarget = relatedTargetKey === 'dialog' ? field.dialogAncestorNode : null;
      view.tree.props.onBlur({ currentTarget: field.containerNode, relatedTarget });
      view = field.render();
      assert.equal(
        view.trigger.props['aria-expanded'],
        true,
        `${label}: listbox must stay mounted until click completes`
      );
      assert.equal(field.blurCount, 0, `${label}: premature onBlur should not fire during option click`);

      dispatch(winListeners, 'pointerup', {});
      dispatch(winListeners, 'mouseup', {});
      view.options[1].props.onClick();
      view = field.render();
      assert.equal(field.value, 'SaaS 版', `${label}: option click should update selected value`);
      assert.equal(view.trigger.props['aria-expanded'], false, `${label}: menu should close after select`);
      await new Promise((resolve) => setTimeout(resolve, 10));
    } finally {
      field.unmount();
    }
  }

  // 3. Re-clicking the trigger button in Safari closes the menu without bouncing back open.
  {
    const field = mountSelectField();
    try {
      let view = field.render();
      view.trigger.props.onClick();
      view = field.render();
      assert.equal(view.trigger.props['aria-expanded'], true);

      view.tree.props.onPointerDownCapture?.();
      view.tree.props.onMouseDownCapture?.();
      let mouseDownPrevented = false;
      view.trigger.props.onMouseDown?.({
        preventDefault() {
          mouseDownPrevented = true;
        }
      });
      assert.equal(mouseDownPrevented, true, 'open trigger mousedown should preventDefault');
      view.tree.props.onBlur({ currentTarget: field.containerNode, relatedTarget: null });
      view = field.render();
      assert.equal(view.trigger.props['aria-expanded'], true);

      dispatch(winListeners, 'pointerup', {});
      dispatch(winListeners, 'mouseup', {});
      view.trigger.props.onClick();
      view = field.render();
      assert.equal(view.trigger.props['aria-expanded'], false);
      await new Promise((resolve) => setTimeout(resolve, 10));
    } finally {
      field.unmount();
    }
  }

  // 4. Outside pointerdown and keyboard Tab blur both close the menu and trigger validation.
  {
    const field = mountSelectField();
    try {
      let view = field.render();
      view.trigger.props.onClick();
      view = field.render();
      assert.equal(view.trigger.props['aria-expanded'], true);

      dispatch(docListeners, 'pointerdown', { target: field.outsideNode });
      view = field.render();
      assert.equal(view.trigger.props['aria-expanded'], false);
      assert.equal(field.blurCount, 1, 'outside pointerdown should trigger onBlur validation');

      view.trigger.props.onClick();
      view = field.render();
      assert.equal(view.trigger.props['aria-expanded'], true);

      view.tree.props.onBlur({
        currentTarget: field.containerNode,
        relatedTarget: field.outsideNode
      });
      view = field.render();
      assert.equal(view.trigger.props['aria-expanded'], false);
      assert.equal(field.blurCount, 2, 'keyboard focus leaving container should trigger onBlur');
    } finally {
      field.unmount();
    }
  }
});
