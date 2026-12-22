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
  const mocks = { '@/lib/runAfterIdle': { runAfterIdle: () => {} } };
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
    configurable: true,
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
    queueMicrotask,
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
  env.mocks['./ConsultationDialogContent'] = () => null;
  env.mocks.react = {
    useEffect: (callback) => callback(),
    useState: (value) => [value, (next) => updates.push(next?.props)]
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
  const focused = [];
  const effects = [];
  env.mocks.react = {
    useEffect: (callback) => effects.push(callback),
    useRef: (initial) => {
      const index = cursor++;
      if (!(index in state)) state[index] = { current: initial };
      return state[index];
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
  const Form = env.load('src/components/contact/ContactForm.tsx').default;
  const render = () => {
    cursor = 0;
    effects.length = 0;
    return Form({ locale: 'zh', ...props });
  };
  // Passing null leaves the form untouched for draft and prefill checks.
  for (const { type, props: field } of initialValues ? collectNodes(render()) : []) {
    if (type === 'input' && ['text', 'tel', 'email'].includes(field.type)) {
      field.onChange({
        target: {
          value:
            field.name in initialValues
              ? initialValues[field.name]
              : field.name === 'phone'
              ? '13800138000'
              : field.name === 'email'
              ? ''
              : 'Example'
        }
      });
    } else if (type === 'input' && field.type === 'radio') {
      if ('consultationTopic' in initialValues) {
        if (field.value === initialValues.consultationTopic) field.onChange();
      } else if (field.value === '私有化部署') {
        field.onChange();
      }
    } else if (type === 'textarea' && field.name in initialValues) {
      field.onChange({ target: { value: initialValues[field.name] } });
    } else if (field?.options) {
      field.onChange(field.name, field.options[0]);
    }
  }
  return {
    render,
    focused,
    async renderWithEffects() {
      render();
      for (const effect of effects) effect();
      await flushBackgroundWork();
      return render();
    },
    submit: () =>
      render().props.onSubmit({
        preventDefault() {},
        currentTarget: {
          querySelector: (selector) => ({
            focus() {
              focused.push(selector);
              findElement(render(), 'div').props.onFocusCapture();
            }
          })
        }
      })
  };
}

function flushBackgroundWork() {
  return new Promise((resolve) => setImmediate(resolve));
}

function findElement(node, type) {
  return collectNodes(node).find((element) => element.type === type);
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

test('consultation dialog loads localized content, tracks opening once and preserves its contact fallback', async () => {
  const capture = {
    source: '案例详情-顶部商务咨询',
    entryPageUrl: '案例详情-顶部商务咨询｜https://fastgpt.cn/customers'
  };
  const dialogEnv = browser(false, { NEXT_PUBLIC_SITE_VARIANT: 'preview' });
  let rendered;
  const ContentStub = () => null;
  dialogEnv.mocks['./ConsultationDialogContent'] = ContentStub;
  dialogEnv.mocks.react = {
    useEffect: (callback) => callback(),
    useState: (initial) => [initial, (next) => { rendered = next; }]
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
  const open = () => dialogEnv.listeners.click({ target: trigger, button: 0, preventDefault() {} });
  const pending = open();
  assert.equal(rendered.props.locale, 'zh');
  await pending;
  const contentElement = rendered;
  assert.equal(contentElement.type, ContentStub);
  assert.ok(contentElement.props.copy.title);
  assert.equal(contentElement?.props.locale, 'zh');
  assert.equal(contentElement?.props.rybbitConsultCapture?.source, capture.source);
  assert.equal(contentElement?.props.rybbitConsultCapture?.entryPageUrl, capture.entryPageUrl);

  const contentEnv = browser();
  const ContactFormStub = () => null;
  const events = [];
  contentEnv.window.rybbit = { event: (name, props) => events.push({ name, ...props }) };
  contentEnv.mocks.react = {
    useRef: (value) => ({ current: value }),
    useState: (initial) => [initial, () => {}]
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
  const content = Content(contentElement.props);
  const modal = findElement(content, 'DialogContent');
  modal.props.onOpenAutoFocus({ preventDefault() {} });
  modal.props.onOpenAutoFocus({ preventDefault() {} });
  const hotline = findElement(content, 'a');
  assert.equal(hotline.props.href, 'tel:4006992336');
  hotline.props.onClick();
  assert.deepEqual(events, [
    { name: 'consult_modal_open', source_id: 'customers_hero', variant: 'modal' },
    { name: 'consult_hotline_click', source_id: 'customers_hero', variant: 'modal' }
  ]);
  const formElement = findElement(content, ContactFormStub);
  assert.equal(formElement?.props.rybbitConsultCapture?.source, capture.source);
  assert.equal(formElement?.props.rybbitConsultCapture?.entryPageUrl, capture.entryPageUrl);
  assert.equal(formElement?.props.locale, 'zh');

  contentElement.props.onClose();
  dialogEnv.mocks['@/locales/zh.json'] = { Home: {} };
  let redirected;
  dialogEnv.window.location.assign = (url) => { redirected = url; };
  const cancelled = open();
  rendered.props.onClose();
  await cancelled;
  assert.equal(redirected, undefined, 'dismissal must cancel a late redirect');

  await open();
  assert.equal(rendered, null);
  const destination = new URL(trigger.href, dialogEnv.window.location.href);
  destination.searchParams.set('consult_entry', 'customers_hero');
  assert.equal(redirected, destination.href);

  for (const [href, expected] of [['/zh-hant/contact', 'zh-hant'], ['/contact', 'en']]) {
    trigger.href = href;
    await open();
    assert.equal(rendered.type, ContentStub);
    assert.equal(rendered.props.locale, expected);
    rendered.props.onClose();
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
      updates: [{ rybbitConsultCapture: capture, submissionSource }]
    } = openDialog(env, props)();
    assert.equal(prevented, true);
    assert.equal(submissionSource, configuredSource?.trim() || 'customers');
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
    assert.deepEqual(events.map((event) => event.name), ['consult_submit_click', 'business_consult_submit_success']);
    assert.equal(events[1].source, entryLabel);
    assert.equal(events[1].source_id, entrySource);
    assert.equal(events[1].crm_visitor_id, requests[0].visitor_id);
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
      assert.deepEqual(events.map((event) => event.name), ['consult_submit_click', 'business_consult_submit_success']);
      const success = events[1];
      assert.equal(success.source_id, source);
      assert.equal(success.submission_id, source);
      assert.equal(success.crm_visitor_id, env.load('src/lib/leadAttribution.ts').getVisitorId());
      assert.equal(success.source, label);
      assert.equal(success.page_url, page);
      assert.equal(success.entry_page_url, `${label}｜${page}`);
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
      event: (name, props) => {
        if (scenario === 'sdk-error') throw new Error('SDK failed');
        if (name === 'business_consult_submit_success') events.push(JSON.parse(JSON.stringify(props)));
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
      assert.equal(events[0].source_id, 'direct');
      assert.equal(events[0].variant, 'page');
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

test('self-hosted pricing forwards campaign fields only to same-origin pricing and contact', () => {
  const env = browser();
  vm.runInContext(env.load('src/lib/contactLinkAttribution.ts').contactLinkAttributionScript, env.context);
  const click = (href) => {
    const target = new env.Element(href);
    env.listeners.click({ target });
    return new URL(target.href, env.window.location);
  };
  env.window.location = new URL('https://fastgpt.cn/?source=partner&utm_source=bing&email=private');
  assert.equal(click('/price').search, '');
  assert.equal(click('/docs/price#self-hosted').search, '');
  assert.equal(click('https://example.org/price#self-hosted').search, '');
  for (const prefix of ['', '/zh-hant']) {
    const price = click(prefix + '/price#self-hosted');
    assert.equal(price.hash, '#self-hosted');
    assert.equal(price.search, '?source=partner&utm_source=bing');
    const landing = env.window.location;
    env.window.location = price;
    const contact = click(prefix + '/contact');
    assert.equal(contact.searchParams.get('source_page_path'), price.pathname);
    assert.equal(contact.searchParams.get('source'), 'partner');
    env.window.location = landing;
  }
});

test('homepage case links preserve the landing source through the detail consultation', () => {
  const env = browser();
  vm.runInContext(env.load('src/lib/contactLinkAttribution.ts').contactLinkAttributionScript, env.context);
  const detail = '/customers/internet-it-technology/ai-technical-documentation-assistant';
  const follow = (href, caseCard = false) => {
    const target = new env.Element(href);
    if (caseCard) target.setAttribute('data-rybbit-prop-source', 'home_case_study');
    env.listeners.pointerdown({ target });
    env.listeners.click({ target });
    return new URL(target.href, env.window.location);
  };
  env.window.location = new URL(
    'https://fastgpt.cn/?source=partner&utm_source=bing&msclkid=ad42' +
      '&source_page_path=%2Fprevious&visitor_id=ignore&consult_entry=ignore&email=ignore'
  );
  assert.equal(follow(detail).search, '');
  assert.equal(follow('https://example.org' + detail, true).search, '');
  env.window.location = follow(detail, true);
  assert.equal(env.window.location.search, '?source=partner&utm_source=bing&msclkid=ad42');
  const contact = follow('/contact?source=customers');
  assert.equal(contact.searchParams.get('source'), 'partner');
  assert.equal(contact.searchParams.get('source_page_path'), detail);
  assert.equal(contact.searchParams.get('msclkid'), 'ad42');

  env.window.location = new URL('https://fastgpt.cn/');
  env.window.location = follow(detail, true);
  assert.equal(follow('/contact?source=customers').searchParams.get('source'), 'customers');
});

test('fallback keeps a known entry separate from CRM source and ignores arbitrary IDs', async () => {
  const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  const events = [];
  let lead;
  env.window.rybbit = { event: (name, props) => events.push({ name, ...props }) };
  env.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url, options) => {
      if (url.endsWith('/contacts/submit')) lead = JSON.parse(options.body);
      return { ok: true, json: async () => ({ submission_id: 'saved' }) };
    }
  };
  env.window.location = new URL('https://fastgpt.cn/contact?source=partner&source_page_path=%2Fprice');
  for (const id of ['', 'constructor', 'price_self_unknown']) {
    const direct = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    direct.window.location = new URL(env.window.location);
    direct.window.location.searchParams.set('consult_entry', id);
    const tree = await renderForm(direct, {}, null).renderWithEffects();
    assert.equal(collectNodes(tree).some((node) => node.props?.checked), false);
  }
  env.window.location.searchParams.set('consult_entry', 'price_self_commercial');
  const form = renderForm(env, {}, null);
  const tree = await form.renderWithEffects();
  for (const { props } of collectNodes(tree)) {
    if (['name', 'company', 'phone'].includes(props?.name)) {
      props.onChange({ target: { value: props.name === 'phone' ? '13800138000' : 'Example' } });
    }
  }
  await form.submit();
  await flushBackgroundWork();
  assert.ok(lead, 'the restored topic must pass validation without reselection');
  assert.equal(lead.consultation_topic, '私有化部署');
  assert.equal(lead.source, 'partner');
  assert.equal(lead.source_page_path, '/price');
  assert.equal(events.at(-1).name, 'business_consult_submit_success');
  assert.equal(events.at(-1).source_id, 'price_self_commercial');
  assert.equal(events.at(-1).entry_page_url, '价格页-私有化商业版商务咨询｜https://fastgpt.cn/price');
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
  assert.equal(updates[0].rybbitConsultCapture.source, '案例详情-顶部商务咨询');
  assert.equal(updates[0].rybbitConsultCapture.entryPageUrl, '案例详情-顶部商务咨询｜https://fastgpt.cn/customers');
  assert.equal(updates[0].submissionSource, 'customers');
  assert.deepEqual(click(), { prevented: true, updates: [] });
  for (const href of ['/customers/example', '/price#self-hosted', 'https://example.test/contact']) {
    const navigate = openDialog(browser(), { ...props, href });
    assert.deepEqual(navigate(), { prevented: false, updates: [] });
  }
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

test('isValidPhone and isValidEmail match CRM validation for phone-only and optional email fields', () => {
  const env = browser();
  const { isValidPhone, isValidEmail } = env.load('src/lib/contactSubmission.ts');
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
    '400-800-1234'
  ]) {
    assert.equal(isValidPhone(valid), true, `expected valid phone: ${valid}`);
  }
  for (const invalid of [
    '',
    '   ',
    'bad',
    '123456',
    '0000000000',
    '010-12345',
    'sales@example.com',
    'sales@example',
    '@example.com'
  ]) {
    assert.equal(isValidPhone(invalid), false, `expected invalid phone: ${invalid}`);
  }
  for (const valid of ['sales@example.com', '  alice.smith+biz@company.co.uk  ']) {
    assert.equal(isValidEmail(valid), true, `expected valid email: ${valid}`);
  }
  for (const invalid of ['', '   ', '13800138000', 'sales@example', '@example.com']) {
    assert.equal(isValidEmail(invalid), false, `expected invalid email: ${invalid}`);
  }
});

test('ContactForm defers phone feedback until blur or submit and focuses the first invalid field', async () => {
  const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  const events = [];
  env.window.rybbit = { event: (name) => events.push(name) };
  const form = renderForm(env, {}, { phone: '1', consultationTopic: '' });
  const phone = () => collectNodes(form.render()).find((node) => node.props?.name === 'phone').props;
  assert.equal(phone()['aria-invalid'], false);
  phone().onBlur();
  assert.equal(phone()['aria-invalid'], true);
  phone().onChange({ target: { value: '13' } });
  assert.equal(phone()['aria-invalid'], false);
  await form.submit();
  assert.equal(phone()['aria-invalid'], true);
  assert.match(form.focused[0], /phone/);
  assert.deepEqual(events, ['consult_submit_click', 'consult_submit_error']);
  phone().onChange({ target: { value: '13800138000' } });
  await form.submit();
  assert.match(form.focused[1], /consultation_topic/);
});

test('consultation funnel tracks the first field and every attempt with safe error categories', async () => {
  const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  const events = [];
  env.window.rybbit = { event: (name, props) => events.push({ name, ...props }) };
  let status;
  env.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url) => {
      if (!url.endsWith('/contacts/submit')) return { ok: true };
      if (!status) throw new Error('Sensitive message');
      return { ok: false, status, json: async () => ({ detail: 'Sensitive detail' }) };
    }
  };
  const capture = env.load('src/lib/rybbitConversion.ts').createRybbitConsultCapture('home_hero_consult');
  const form = renderForm(env, { variant: 'modal', rybbitConsultCapture: capture }, { phone: '1' });
  assert.deepEqual(events, []);
  const fields = findElement(form.render(), 'div').props;
  fields.onFocusCapture();
  fields.onChangeCapture();
  findElement(form.render(), 'div').props.onFocusCapture();
  await form.submit();
  const meta = { source_id: 'home_hero_consult', variant: 'modal' };
  const attempt = { name: 'consult_submit_click', ...meta };
  assert.deepEqual(events.splice(0), [
    { name: 'consult_form_first_focus', ...meta },
    attempt,
    { name: 'consult_submit_error', ...meta, reason: 'validation', field: 'phone' }
  ]);
  const phone = () => collectNodes(form.render()).find((node) => node.props?.name === 'phone').props;
  phone().onChange({ target: { value: '13800138000' } });
  for (const [code, reason] of [
    [422, 'crm_validation'],
    [429, 'rate_limit'],
    [500, 'crm_error'],
    [0, 'request_failed']
  ]) {
    status = code;
    const pending = form.submit();
    assert.equal(phone().readOnly, true);
    await pending;
    assert.equal(phone().readOnly, false);
    assert.deepEqual(events.splice(0), [attempt, { name: 'consult_submit_error', ...meta, reason }]);
  }
});

test('CRM submissions bound attribution labels without changing the visitor record or UTM', () => {
  for (const [source, clickId] of [
    ['a'.repeat(80), 'b'.repeat(200)],
    ['a'.repeat(81), 'b'.repeat(201)],
    ['a'.repeat(128), 'b'],
    ['a'.repeat(79) + '🚀z', 'b'],
    ['a'.repeat(105) + '🚀z', 'b'.repeat(199) + '🚀']
  ]) {
    const env = browser(true);
    env.window.location = new URL('https://fastgpt.cn/?utm_medium=cpc');
    env.window.location.searchParams.set('utm_source', source);
    env.window.location.searchParams.set('msclkid', clickId);
    const sdk = env.load('src/lib/leadAttribution.ts');
    sdk.trackVisit();
    const fields = sdk.buildContactAttributionFields();
    assert.equal(fields.utm_source, source);
    for (const key of ['first_touch_source', 'last_touch_source', 'channel_l2']) {
      assert.equal(fields[key], Array.from(source).slice(0, 80).join(''));
    }
    for (const key of ['first_touch_channel', 'last_touch_channel']) {
      assert.equal(fields[key], Array.from('paid_search · ' + source).slice(0, 120).join(''));
    }
    assert.equal(fields.click_id, Array.from(clickId).length > 200 ? '' : clickId);
    assert.equal(sdk.getAttributionPayload().click_id, clickId);
    assert.equal(sdk.getAttributionPayload().first_touch_source, source);
  }
});

test('blocked cookies and local storage preserve visitor identity and URL attribution on submit', async () => {
  for (const incoming of ['', 'from-docs']) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    const blocked = () => {
      throw new DOMException('Blocked', 'SecurityError');
    };
    Object.defineProperty(env.document, 'cookie', { get: blocked, set: blocked });
    Object.defineProperty(env.window, 'localStorage', { get: blocked });
    env.window.location = new URL(
      'https://fastgpt.cn/contact?source=docs&utm_source=ad&visitor_id=' + incoming
    );
    const requests = [];
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async (url, options) => {
        if (url.endsWith('/contacts/submit')) requests.push(JSON.parse(options.body));
        return { ok: true, json: async () => ({ submission_id: 'saved' }) };
      }
    };
    const id = env.load('src/lib/leadAttribution.ts').getVisitorId();
    assert.ok(id);
    if (incoming) assert.equal(id, incoming);
    const form = renderForm(env);
    await form.submit();
    assert.equal(form.render().props.role, 'status');
    assert.equal(requests[0].visitor_id, id);
    assert.equal(requests[0].source, 'docs');
    assert.equal(requests[0].utm_source, 'ad');
  }
});

test('ContactForm accepts landlines, fullwidth international phones, and optional email on submit while blocking invalid email or email-in-phone', async () => {
  for (const [phone, email, expectedEmail] of [
    ['021-88881234', '', null],
    ['021-88881234', '\u3000', null],
    ['＋86 138－0013－8000', '  sales@example.com  ', 'sales@example.com'],
    ['＋86 138－0013－8000', '\u3000sales@example.com\u3000', 'sales@example.com']
  ]) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    const requests = [];
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async (url, options) => {
        if (url.endsWith('/contacts/submit')) requests.push(JSON.parse(options.body));
        return { ok: true, status: 201, json: async () => ({ submission_id: 'sub-1' }) };
      }
    };
    const form = renderForm(env, {}, { phone, email });
    assert.equal(form.render().props.ref, undefined, 'ContactForm must rely on custom validation without native reportValidity ref');
    await form.submit();
    assert.equal(requests.length, 1, `${phone} / ${JSON.stringify(email)}`);
    assert.equal(requests[0].phone, phone);
    assert.equal(requests[0].email, expectedEmail);
    assert.equal(form.render().props.role, 'status', phone);
  }

  for (const [values, expectedInvalidField] of [
    [{ phone: 'sales@example.com', email: '' }, 'phone'],
    [{ phone: '13800138000', email: 'not-an-email' }, 'email']
  ]) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    const requests = [];
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async (url, options) => {
        if (url.endsWith('/contacts/submit')) requests.push(JSON.parse(options.body));
        return { ok: true, status: 201, json: async () => ({ submission_id: 'sub-blocked' }) };
      }
    };
    const form = renderForm(env, {}, values);
    await form.submit();
    assert.equal(requests.length, 0, expectedInvalidField);
    const nodes = collectNodes(form.render());
    const targetInput = nodes.find(
      (node) => node.type === 'input' && node.props?.name === expectedInvalidField
    );
    assert.equal(targetInput.props['aria-invalid'], true, expectedInvalidField);
  }
});

test('ContactForm surfaces zh CRM 429 and 422 details and highlights phone or email errors', async () => {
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
    '请输入有效的手机号或电话号码',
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
    assert.match(JSON.stringify(alert), /请输入有效的手机号或电话号码/);
    const phoneInput = nodes.find((node) => node.type === 'input' && node.props?.name === 'phone');
    assert.equal(phoneInput.props['aria-invalid'], true);
  }

  for (const detail of [
    '请输入有效的邮箱地址',
    [{ loc: ['body', 'email'], msg: 'invalid email' }]
  ]) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async () => ({
        ok: false,
        status: 422,
        json: async () => ({ detail })
      })
    };
    const form = renderForm(env, {}, { email: 'sales@example.com' });
    await form.submit();
    const nodes = collectNodes(form.render());
    const alert = nodes.find((node) => node.type === 'div' && node.props?.role === 'alert');
    assert.match(JSON.stringify(alert), /请输入有效的邮箱地址/);
    const emailInput = nodes.find((node) => node.type === 'input' && node.props?.name === 'email');
    assert.equal(emailInput.props['aria-invalid'], true);
  }

  for (const detail of [
    [
      { loc: ['body', 'phone'], msg: 'invalid phone' },
      { loc: ['body', 'email'], msg: 'invalid email' }
    ],
    [
      { loc: ['body', 'email'], msg: 'invalid email' },
      { loc: ['body', 'contact'], msg: 'invalid contact' }
    ]
  ]) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: async () => ({
        ok: false,
        status: 422,
        json: async () => ({ detail })
      })
    };
    const form = renderForm(env, {}, { email: 'sales@example.com' });
    await form.submit();
    const nodes = collectNodes(form.render());
    const alert = nodes.find((node) => node.type === 'div' && node.props?.role === 'alert');
    assert.match(JSON.stringify(alert), /请输入有效的手机号或电话号码/);
    const phoneInput = nodes.find((node) => node.type === 'input' && node.props?.name === 'phone');
    const emailInput = nodes.find((node) => node.type === 'input' && node.props?.name === 'email');
    assert.equal(phoneInput.props['aria-invalid'], true);
    assert.equal(emailInput.props['aria-invalid'], true);
  }
});

test('resolveCrmSubmitError tolerates malformed non-string loc segments on 422 and 429', async () => {
  const env = browser();
  const { resolveCrmSubmitError } = env.load('src/lib/contactSubmission.ts');
  const malformedPayload = { detail: [{ loc: [{ toString: null }] }] };

  const res422 = await resolveCrmSubmitError(
    { status: 422, json: async () => malformedPayload },
    {
      locale: 'zh',
      genericError: 'generic',
      rateLimitError: 'rate-limit',
      phoneError: 'phone',
      emailError: 'email'
    }
  );
  assert.deepEqual({ ...res422 }, { message: 'generic', invalidPhone: false, invalidEmail: false });

  const res429 = await resolveCrmSubmitError(
    { status: 429, json: async () => malformedPayload },
    {
      locale: 'zh',
      genericError: 'generic',
      rateLimitError: 'rate-limit',
      phoneError: 'phone',
      emailError: 'email'
    }
  );
  assert.deepEqual(
    { ...res429 },
    { message: 'rate-limit', invalidPhone: false, invalidEmail: false }
  );
});

test('ContactForm localizes CRM 422 and 429 errors for non-zh locales without leaking Chinese detail', async () => {
  for (const [status, detail, expectedPattern, expectPhoneInvalid, expectEmailInvalid] of [
    [429, '24 小时内最多提交 5 次咨询，请稍后再试', /Too many submissions/i, false, false],
    [422, '请输入有效的手机号或电话号码', /valid phone number/i, true, false],
    [422, '请输入有效的邮箱地址', /valid email address/i, false, true]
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
    const emailInput = nodes.find((node) => node.type === 'input' && node.props?.name === 'email');
    if (expectPhoneInvalid) assert.match(form.focused[0], /phone/);
    if (expectEmailInvalid) assert.match(form.focused[0], /email/);
    assert.equal(phoneInput.props['aria-invalid'], expectPhoneInvalid);
    assert.equal(emailInput.props['aria-invalid'], expectEmailInvalid);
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
        emailError: 'email',
        bodyTimeoutMs: 20
      }
    ),
    new Promise((resolve) => setTimeout(() => resolve('timed-out'), 100))
  ]);
  assert.notEqual(outcome, 'timed-out');
  assert.equal(outcome.message, 'rate-limit');
  assert.equal(outcome.invalidPhone, false);
  assert.equal(outcome.invalidEmail, false);
});

test('ContactForm renders required phone plus optional email fields and submits nulls for removed CRM fields', async () => {
  const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  const requests = [];
  env.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url, options) => {
      if (url.endsWith('/contacts/submit')) requests.push(JSON.parse(options.body));
      return { ok: true, status: 201, json: async () => ({ submission_id: 'streamlined-1' }) };
    }
  };

  const form = renderForm(env, {}, { consultationTopic: 'SaaS 版', notes: '' });
  const nodes = collectNodes(form.render());

  assert.equal(
    nodes.some((node) => node.type === 'select'),
    false,
    'ContactForm should no longer render custom or native select dropdowns'
  );
  const textInputs = nodes.filter(
    (node) => node.type === 'input' && ['text', 'tel', 'email'].includes(node.props?.type)
  );
  assert.deepEqual(
    textInputs.map((node) => ({
      name: node.props.name,
      type: node.props.type,
      required: Boolean(node.props.required)
    })),
    [
      { name: 'name', type: 'text', required: true },
      { name: 'company', type: 'text', required: true },
      { name: 'phone', type: 'tel', required: true },
      { name: 'email', type: 'email', required: false }
    ]
  );

  const topicRadios = nodes.filter(
    (node) => node.type === 'input' && node.props?.type === 'radio' && node.props?.name === 'consultation_topic'
  );
  assert.deepEqual(
    topicRadios.map((node) => node.props.value),
    ['私有化部署', 'SaaS 版', '渠道合作', '其他']
  );

  const textarea = nodes.find((node) => node.type === 'textarea' && node.props?.name === 'notes');
  assert(textarea, 'Expected optional notes textarea');
  assert.equal(Boolean(textarea.props.required), false);

  await form.submit();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].name, 'Example');
  assert.equal(requests[0].phone, '13800138000');
  assert.equal(requests[0].email, null);
  assert.equal(requests[0].company, 'Example');
  assert.equal(requests[0].consultation_topic, 'SaaS 版');
  assert.equal(requests[0].position, null);
  assert.equal(requests[0].used_open_source, null);
  assert.equal(requests[0].project_stage, null);
  assert.equal(requests[0].budget, null);
  assert.equal(requests[0].notes, null);
});

test('ContactForm prefills consultation topic only for explicit-intent entries without polluting drafts', async () => {
  for (const [sourceId, expectedTopic] of [
    ['price_self_commercial', '私有化部署'],
    ['price_self_enterprise', '私有化部署'],
    ['price_cloud_custom', 'SaaS 版'],
    ['home_hero_consult', ''],
    ['customers_hero', ''],
    [undefined, '']
  ]) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    const { createRybbitConsultCapture, resolveDefaultConsultationTopic } = env.load(
      'src/lib/rybbitConversion.ts'
    );
    assert.equal(resolveDefaultConsultationTopic(sourceId), expectedTopic, String(sourceId));

    const capture = sourceId ? createRybbitConsultCapture(sourceId) : undefined;
    const form = renderForm(env, { variant: 'modal', rybbitConsultCapture: capture }, null);
    await form.renderWithEffects();
    const tree = await form.renderWithEffects();
    const selectedRadio = collectNodes(tree).find(
      (node) =>
        node.type === 'input' &&
        node.props?.type === 'radio' &&
        node.props?.name === 'consultation_topic' &&
        node.props?.checked === true
    );
    assert.equal(selectedRadio?.props.value || '', expectedTopic, `prefill for ${sourceId}`);
    assert.equal(
      env.window.localStorage.getItem('fastgpt_contact_form_draft'),
      null,
      `untouched prefill for ${sourceId} must not write a draft to localStorage`
    );
  }
});

test('restoring a draft takes priority over the fallback topic without rewriting storage', async () => {
  const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  env.window.location = new URL('https://fastgpt.cn/contact?consult_entry=price_self_commercial');
  const key = 'fastgpt_contact_form_draft';
  const draft = JSON.stringify({ name: 'Example', consultationTopic: '渠道合作' });
  env.window.localStorage.setItem(key, draft);
  const form = renderForm(env, {}, null);
  await form.renderWithEffects();
  const tree = await form.renderWithEffects();
  assert.equal(collectNodes(tree).find((node) => node.props?.checked)?.props.value, '渠道合作');
  assert.equal(env.window.localStorage.getItem(key), draft);
});

test('a successful submission only clears the draft it started with', async () => {
  for (const scenario of ['same', 'edited', 'new']) {
    const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
    const { CONTACT_FORM_STORAGE_KEY: key } = env.load('src/lib/contactFormStorage.ts');
    const storage = env.window.localStorage;
    const submitted = JSON.stringify({ name: 'Example', phone: '13800138000' });
    const newer = JSON.stringify({ name: 'Example', phone: '13800138000', notes: 'Call tomorrow' });
    if (scenario !== 'new') storage.setItem(key, submitted);
    let finish;
    env.mocks['@/lib/fetchWithTimeout'] = {
      fetchWithTimeout: (url) =>
        url.endsWith('/contacts/submit')
          ? new Promise((resolve) => { finish = resolve; })
          : Promise.resolve({ ok: true })
    };
    const form = renderForm(env, { variant: 'modal' });
    const pending = form.submit();
    if (scenario !== 'same') storage.setItem(key, newer);
    finish({ ok: true, json: async () => ({ submission_id: 'saved' }) });
    await pending;
    const success = form.render();
    assert.equal(success.props.role, 'status');
    assert.equal(storage.getItem(key), scenario === 'same' ? null : newer, scenario);
    findElement(success, 'button').props.onClick();
    assert.equal(storage.getItem(key), scenario === 'same' ? null : newer, scenario);
  }
});

test('retrying after a CRM error clears the corrected draft on success', async () => {
  const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  const { CONTACT_FORM_STORAGE_KEY: key } = env.load('src/lib/contactFormStorage.ts');
  const storage = env.window.localStorage;
  let attempts = 0;
  env.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url) =>
      url.endsWith('/contacts/submit') && attempts++ === 0
        ? { ok: false, status: 422, json: async () => ({ detail: [{ loc: ['body', 'phone'] }] }) }
        : { ok: true, json: async () => ({ submission_id: 'saved' }) }
  };
  const form = renderForm(env);
  await form.renderWithEffects();
  const pending = form.submit();
  const loading = form.render();
  assert.equal(findElement(loading, 'fieldset').props.disabled, true);
  assert.equal(findElement(loading, 'textarea').props.readOnly, true);
  await pending;
  assert.equal(JSON.parse(storage.getItem(key)).phone, '13800138000');
  const phone = collectNodes(form.render()).find((node) => node.props?.name === 'phone');
  phone.props.onChange({ target: { value: '13800138001' } });
  await form.renderWithEffects();
  assert.equal(JSON.parse(storage.getItem(key)).phone, '13800138001');
  await form.submit();
  assert.equal(form.render().props.role, 'status');
  assert.equal(storage.getItem(key), null);
});

test('readContactFormDraft preserves surviving fields from legacy 9-field drafts', () => {
  const env = browser();
  const { readContactFormDraft, CONTACT_FORM_STORAGE_KEY } = env.load(
    'src/lib/contactFormStorage.ts'
  );
  env.window.localStorage.setItem(
    CONTACT_FORM_STORAGE_KEY,
    JSON.stringify({
      name: '张工',
      phone: '13800138000',
      company: '环际科技',
      position: 'CTO',
      usedOpenSource: '是',
      consultationTopic: '私有化部署',
      projectStage: '立项阶段/测试使用',
      budget: '10-30 万元',
      notes: '需要私有化部署'
    })
  );

  assert.deepEqual(
    { ...readContactFormDraft() },
    {
      name: '张工',
      phone: '13800138000',
      email: '',
      company: '环际科技',
      consultationTopic: '私有化部署',
      notes: '需要私有化部署'
    }
  );

  env.window.localStorage.setItem(
    CONTACT_FORM_STORAGE_KEY,
    JSON.stringify({
      name: 'Alice',
      phone: 'alice@example.com',
      company: 'Acme',
      consultationTopic: '已废弃选项',
      notes: ''
    })
  );
  assert.deepEqual(
    { ...readContactFormDraft() },
    {
      name: 'Alice',
      phone: '',
      email: 'alice@example.com',
      company: 'Acme',
      consultationTopic: '',
      notes: ''
    }
  );
});

test('ContactForm renders passive privacy notice, open-source links, and localized 9-locale copy', () => {
  for (const [variant, expectedDocsOrigin] of [
    ['cn', 'https://doc.fastgpt.cn'],
    ['io', 'https://doc.fastgpt.io']
  ]) {
    const env = browser(false, {
      NEXT_PUBLIC_SITE_VARIANT: variant,
      NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test'
    });
    const rendered = renderForm(env, { locale: variant === 'cn' ? 'zh' : 'en' }).render();
    const nodes = collectNodes(rendered);
    const offerHook = nodes.find((node) => node.props?.['data-contact-offer-hook'] === 'true');
    assert.ok(offerHook, `${variant}: ContactForm should display the consultation offer hook`);
    assert.equal(
      nodes.some((node) => node.type === 'input' && node.props?.type === 'checkbox'),
      false,
      `${variant}: ContactForm should not add a blocking privacy checkbox`
    );
    const hrefs = nodes.filter((node) => node.type === 'a').map((node) => node.props.href);
    assert(
      hrefs.includes(`${expectedDocsOrigin}/guide/version/cloud/privacy`),
      `${variant}: missing localized privacy policy link`
    );
    assert(
      hrefs.includes(`${expectedDocsOrigin}/guide/getting-started`),
      `${variant}: missing localized docs link`
    );
    assert(
      hrefs.includes('https://github.com/labring/FastGPT'),
      `${variant}: missing GitHub community link`
    );
  }

  const copyEnv = browser();
  const { getContactCopy } = copyEnv.load('src/components/contact/contactCopy.ts');
  assert.equal(getContactCopy('zh').offerHook, '免费申请 POC 与 1v1 方案评估');
  assert.equal(getContactCopy('zh-hant').offerHook, '免費申請 POC 與 1v1 方案評估');
  assert.equal(getContactCopy('en').offerHook, 'Apply for a free POC & 1-on-1 solution review');
  assert.equal(getContactCopy('zh').fields.notes, '留言内容');
  for (const locale of ['zh', 'zh-hant', 'en', 'ja', 'ar', 'vi', 'th', 'id', 'ms']) {
    const copy = getContactCopy(locale);
    assert(copy.offerHook, `${locale}: missing offerHook`);
    assert(copy.fields.phone, `${locale}: missing phone label`);
    assert(copy.fields.email, `${locale}: missing email label`);
    assert(copy.emailError, `${locale}: missing emailError`);
    assert(copy.fields.notes, `${locale}: missing notes label`);
    assert(copy.privacyLinkText, `${locale}: missing privacyLinkText`);
    assert(copy.openSourceDocsLinkText, `${locale}: missing openSourceDocsLinkText`);
    assert(copy.openSourceCommunityLinkText, `${locale}: missing openSourceCommunityLinkText`);
  }
});

test('classifyVisit prioritizes paid click IDs over missing or unknown utm_medium while preserving explicit medium', () => {
  const env = browser();
  const { classifyVisit } = env.load('src/lib/leadAttribution.ts');
  const now = '2026-12-08T10:00:00.000Z';

  const bingPaidWithSource = classifyVisit({
    search: '?utm_source=bing&msclkid=abc123',
    referrer: 'https://www.bing.com/search?q=fastgpt',
    landingUrl: 'https://fastgpt.cn/guide/fastgpt-vs-dify?utm_source=bing&msclkid=abc123',
    now
  });
  assert.equal(bingPaidWithSource.channel_l1, 'paid_search');
  assert.equal(bingPaidWithSource.channel_l2, 'bing');
  assert.equal(bingPaidWithSource.is_paid, true);
  assert.equal(bingPaidWithSource.click_id, 'abc123');

  const upperMsclkid = classifyVisit({
    search: '?utm_source=bing.com&utm_medium=custom_tag&MSCLKID=UPPER-99',
    referrer: '',
    landingUrl: 'https://fastgpt.cn/?MSCLKID=UPPER-99',
    now
  });
  assert.equal(upperMsclkid.channel_l1, 'paid_search');
  assert.equal(upperMsclkid.channel_l2, 'bing.com');
  assert.equal(upperMsclkid.is_paid, true);
  assert.equal(upperMsclkid.click_id, 'UPPER-99');

  const explicitEmail = classifyVisit({
    search: '?utm_source=bing&utm_medium=email&msclkid=abc123',
    referrer: '',
    landingUrl: 'https://fastgpt.cn/?utm_source=bing&utm_medium=email&msclkid=abc123',
    now
  });
  assert.equal(explicitEmail.channel_l1, 'owned');
  assert.equal(explicitEmail.is_paid, false);

  const organicSearchFallback = classifyVisit({
    search: '?utm_source=bing.com',
    referrer: '',
    landingUrl: 'https://fastgpt.cn/?utm_source=bing.com',
    now
  });
  assert.equal(organicSearchFallback.channel_l1, 'organic_search');
  assert.equal(organicSearchFallback.is_paid, false);
});

test('contactLinkAttribution forwards source_page_path from upstream pages and ContactForm submits landing + source page', async () => {
  const env = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  env.window.location = new URL('https://fastgpt.cn/guide/rag-deploy?utm_source=bing&msclkid=clk-42');
  const sdk = env.load('src/lib/leadAttribution.ts');
  sdk.trackVisit();

  vm.runInContext(
    env.load('src/lib/contactLinkAttribution.ts').contactLinkAttributionScript,
    env.context
  );
  const anchor = new env.Element('/contact?source=home-cn');
  env.listeners.click({ target: anchor });
  const forwardedUrl = new URL(anchor.href, env.window.location.origin);
  assert.equal(forwardedUrl.pathname, '/contact');
  assert.equal(forwardedUrl.searchParams.get('source_page_path'), '/guide/rag-deploy');
  assert.equal(forwardedUrl.searchParams.get('utm_source'), 'bing');
  assert.equal(forwardedUrl.searchParams.get('msclkid'), 'clk-42');

  // Navigate to /contact with forwarded query and submit page form
  env.window.location = forwardedUrl;
  const requests = [];
  env.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url, options) => {
      if (url.endsWith('/contacts/submit')) requests.push(JSON.parse(options.body));
      return { ok: true, json: async () => ({ submission_id: 'lead-1' }) };
    }
  };
  await renderForm(env, { variant: 'page' }).submit();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].source_page_path, '/guide/rag-deploy');
  assert.equal(requests[0].first_landing_url, 'https://fastgpt.cn/guide/rag-deploy');
  assert.equal(requests[0].channel_l1, 'paid_search');
  assert.equal(requests[0].last_touch_channel, 'paid_search · bing');
  assert.equal(requests[0].is_paid, true);
  assert.equal(requests[0].click_id, 'clk-42');
  assert.equal(requests[0].utm_source, 'bing');

  // Direct visit to /contact records /contact as source_page_path
  const directEnv = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  directEnv.window.location = new URL('https://fastgpt.cn/contact');
  directEnv.document.referrer = 'https://www.google.com/';
  const directRequests = [];
  directEnv.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url, options) => {
      if (url.endsWith('/contacts/submit')) directRequests.push(JSON.parse(options.body));
      return { ok: true, json: async () => ({ submission_id: 'lead-2' }) };
    }
  };
  await renderForm(directEnv, { variant: 'page' }).submit();
  assert.equal(directRequests.length, 1);
  assert.equal(directRequests[0].source_page_path, '/contact');
  assert.equal(directRequests[0].first_landing_url, 'https://fastgpt.cn/contact');
  assert.equal(directRequests[0].channel_l1, 'organic_search');

  // Modal submission on an article page records the article page path
  const modalEnv = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  modalEnv.window.location = new URL('https://fastgpt.cn/faq/how-to-check-the-number');
  const modalRequests = [];
  modalEnv.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url, options) => {
      if (url.endsWith('/contacts/submit')) modalRequests.push(JSON.parse(options.body));
      return { ok: true, json: async () => ({ submission_id: 'lead-3' }) };
    }
  };
  const capture = modalEnv
    .load('src/lib/rybbitConversion.ts')
    .createRybbitConsultCapture('faq_detail_sidebar_consult');
  await renderForm(modalEnv, { variant: 'modal', rybbitConsultCapture: capture }).submit();
  assert.equal(modalRequests.length, 1);
  assert.equal(modalRequests[0].source_page_path, '/faq/how-to-check-the-number');
  assert.equal(modalRequests[0].first_landing_url, 'https://fastgpt.cn/faq/how-to-check-the-number');
});

test('/contact/embed preserves forwarded source_page_path and trusted docs referrers without collapsing to /contact/embed', async () => {
  // 1. Docs iframe passes source_page_path query param to /contact/embed (which uses variant="modal" without rybbitConsultCapture)
  const queryEnv = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  queryEnv.window.location = new URL(
    'https://fastgpt.cn/contact/embed?source=docs&utm_source=docs&utm_medium=referral&source_page_path=%2Fself-host%2Fdeploy%2Fdocker'
  );
  queryEnv.document.referrer = 'https://doc.fastgpt.cn/';
  const queryRequests = [];
  queryEnv.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url, options) => {
      if (url.endsWith('/contacts/submit')) queryRequests.push(JSON.parse(options.body));
      return { ok: true, json: async () => ({ submission_id: 'embed-1' }) };
    }
  };
  await renderForm(queryEnv, { variant: 'modal' }).submit();
  assert.equal(queryRequests.length, 1);
  assert.equal(queryRequests[0].source, 'docs');
  assert.equal(queryRequests[0].source_page_path, '/self-host/deploy/docker');

  // 2. Full docs URL passed via source_page_path is normalized to its pathname
  const fullUrlEnv = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  fullUrlEnv.window.location = new URL(
    'https://fastgpt.cn/zh/contact/embed?source=docs&source_page_path=https%3A%2F%2Fdoc.fastgpt.cn%2Fguide%2Fgetting-started%3Ftab%3D1'
  );
  const fullUrlRequests = [];
  fullUrlEnv.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url, options) => {
      if (url.endsWith('/contacts/submit')) fullUrlRequests.push(JSON.parse(options.body));
      return { ok: true, json: async () => ({ submission_id: 'embed-2' }) };
    }
  };
  await renderForm(fullUrlEnv, { variant: 'modal' }).submit();
  assert.equal(fullUrlRequests.length, 1);
  assert.equal(fullUrlRequests[0].source_page_path, '/guide/getting-started');

  // 3. Trusted docs referrer with a non-root path works as fallback when source_page_path query is absent
  const refPathEnv = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  refPathEnv.window.location = new URL('https://fastgpt.cn/contact/embed?source=docs');
  refPathEnv.document.referrer = 'https://doc.fastgpt.cn/guide/version/commercial';
  const refPathRequests = [];
  refPathEnv.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url, options) => {
      if (url.endsWith('/contacts/submit')) refPathRequests.push(JSON.parse(options.body));
      return { ok: true, json: async () => ({ submission_id: 'embed-3' }) };
    }
  };
  await renderForm(refPathEnv, { variant: 'modal' }).submit();
  assert.equal(refPathRequests.length, 1);
  assert.equal(refPathRequests[0].source_page_path, '/guide/version/commercial');

  // 4. Cross-origin origin-only referrer (strict-origin-when-cross-origin) must NOT misattribute to '/'
  const originOnlyEnv = browser(false, { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' });
  originOnlyEnv.window.location = new URL('https://fastgpt.cn/contact/embed?source=docs');
  originOnlyEnv.document.referrer = 'https://doc.fastgpt.cn/';
  const originOnlyRequests = [];
  originOnlyEnv.mocks['@/lib/fetchWithTimeout'] = {
    fetchWithTimeout: async (url, options) => {
      if (url.endsWith('/contacts/submit')) originOnlyRequests.push(JSON.parse(options.body));
      return { ok: true, json: async () => ({ submission_id: 'embed-4' }) };
    }
  };
  await renderForm(originOnlyEnv, { variant: 'modal' }).submit();
  assert.equal(originOnlyRequests.length, 1);
  assert.equal(originOnlyRequests[0].source_page_path, '/contact/embed');
});

function renderNodeToHtml(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(renderNodeToHtml).join('');
  if (typeof node.type === 'function') return renderNodeToHtml(node.type(node.props || {}));
  const attrs = Object.entries(node.props || {})
    .filter(([key, value]) => key !== 'children' && value !== undefined && value !== false)
    .map(([key, value]) => {
      if (typeof value === 'function') return '';
      const attrName = key === 'className' ? 'class' : key;
      return ` ${attrName}="${value === true ? 'true' : String(value)}"`;
    })
    .join('');
  const children = renderNodeToHtml(node.props?.children);
  return `<${node.type}${attrs}>${children}</${node.type}>`;
}

test('verify-i18n-seo Traditional Chinese Contact assertions match rendered split phone/email form across variants', () => {
  const { EXPECTED_TRADITIONAL_CONTACT_COPY, verifyContactExperience } = require('./verify-i18n-seo');

  const renderTraditionalPage = (envOverrides) => {
    const env = browser(false, envOverrides);
    const form = renderForm(env, { locale: 'zh-hant', variant: 'page' });
    return `<html><button aria-label="Switch language"></button>${renderNodeToHtml(form.render())}</html>`;
  };

  const makeResolver = (traditionalHtml) => (route) => {
    if (route === '/contact' || route === '/zh/contact') {
      return '<html><button aria-label="Switch language"></button></html>';
    }
    if (route === '/ja/contact') {
      return '<html><h1>Contact Us</h1></html>';
    }
    if (route === '/zh-hant/contact') {
      return traditionalHtml;
    }
    throw new Error(`Unexpected route: ${route}`);
  };

  const ioConfiguredHtml = renderTraditionalPage({
    NEXT_PUBLIC_SITE_VARIANT: 'io',
    NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test'
  });
  verifyContactExperience({
    variant: 'io',
    env: { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' },
    resolveHtml: makeResolver(ioConfiguredHtml)
  });

  const previewDisabledHtml = renderTraditionalPage({
    NEXT_PUBLIC_SITE_VARIANT: 'preview',
    NEXT_PUBLIC_CRM_API_URL: ''
  });
  verifyContactExperience({
    variant: 'preview',
    env: { NEXT_PUBLIC_CRM_API_URL: '' },
    resolveHtml: makeResolver(previewDisabledHtml)
  });

  const previewConfiguredHtml = renderTraditionalPage({
    NEXT_PUBLIC_SITE_VARIANT: 'preview',
    NEXT_PUBLIC_CRM_API_URL: 'https://crm-preview.invalid'
  });
  verifyContactExperience({
    variant: 'preview',
    env: { NEXT_PUBLIC_CRM_API_URL: 'https://crm-preview.invalid' },
    resolveHtml: makeResolver(previewConfiguredHtml)
  });

  const ioUnconfiguredHtml = renderTraditionalPage({
    NEXT_PUBLIC_SITE_VARIANT: 'io',
    NEXT_PUBLIC_CRM_API_URL: ''
  });
  verifyContactExperience({
    variant: 'io',
    env: { NEXT_PUBLIC_CRM_API_URL: '' },
    resolveHtml: makeResolver(ioUnconfiguredHtml)
  });

  for (const snippet of EXPECTED_TRADITIONAL_CONTACT_COPY) {
    assert.throws(
      () =>
        verifyContactExperience({
          variant: 'io',
          env: { NEXT_PUBLIC_CRM_API_URL: 'https://crm.example.test' },
          resolveHtml: makeResolver(ioConfiguredHtml.replace(snippet, ''))
        }),
      /Traditional Chinese Contact is missing/
    );
    assert.throws(
      () =>
        verifyContactExperience({
          variant: 'preview',
          env: { NEXT_PUBLIC_CRM_API_URL: '' },
          resolveHtml: makeResolver(previewDisabledHtml.replace(snippet, ''))
        }),
      /Traditional Chinese Contact is missing/
    );
  }
});
