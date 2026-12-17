/**
 * 全链路渠道归因引擎（五段降级判定 · Last Non-Direct Click）
 *
 * 把每次访问唯一归到一个渠道，区分 付费 / 自然 / AI / 直接。
 * 参考《FastGPT CRM 精细分类与全链路归因方案 V1.2》，因官网无微信 OAuth，
 * 去掉微信 openid/scene 那一层（将来接公众号/小程序再补）。
 *
 * 判定优先级：
 *   ① 显式 UTM medium → 按 utm_medium 映射 Paid / Owned / Referral
 *   ② 广告 Click ID（即使携带 utm_source 但缺少/未识别 utm_medium，仍优先判为付费）→ 强制 Paid
 *   ③ 未识别 medium 的 UTM 参数 → 按 utm_source 匹配搜索引擎或 Referral
 *   ④ HTTP Referrer → 搜索引擎 / AI 平台(LLM) / 社媒 / 其他外域
 *   ⑤ 全部失败 → Direct（兜底，永不覆盖已有归因）
 *
 * channel_l1 为 canonical key（后端 / 飞书侧做中文映射），channel_l2 为具体来源名。
 */

import {
  clearAttribution as clearStoredAttribution,
  getAttributionStorageStatus as getStoredAttributionStatus,
  loadAttributionSnapshot,
  saveAttributionSnapshot,
  type AttributionStorageStatusSnapshot
} from '@/lib/attribution/storage/adapter';
import { getConfiguredCookieDomain, getStorageOptions } from '@/lib/attribution/config';
import { resolveCookieDomain } from '@/lib/attribution/primitives/domain';
import { canonicalizeUrl } from '@/lib/attribution/primitives/url';
import { getVisitorId, resetGeneratedVisitorId } from '@/lib/visitorId';
import { fetchWithTimeout } from '@/lib/fetchWithTimeout';
import type { AdsUtmParams } from '@/lib/adsAttribution';

export { configureAttribution, type AttributionConfiguration } from '@/lib/attribution/config';

export { getVisitorId } from '@/lib/visitorId';

export type ChannelL1 =
  | 'paid_search'
  | 'paid_feed'
  | 'paid_social'
  | 'organic_search'
  | 'organic_social'
  | 'llm'
  | 'referral'
  | 'owned'
  | 'direct';

const configuredAttributionSource = process.env.NEXT_PUBLIC_ATTRIBUTION_SOURCE?.trim();
export const DEFAULT_ATTRIBUTION_SOURCE = configuredAttributionSource?.slice(0, 128) || '未知';

export interface TouchPoint {
  channel_l1: ChannelL1;
  channel_l2: string; // 具体来源，如 Bing / 豆包 / 知乎；无则空串
  is_paid: boolean;
  label: string; // 人类可读：l2 ? `${l1中文? no -> l1} · ${l2}` : l1（这里用 l1 key 拼，中文在后端映射）
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
  click_id: string;
  referrer: string;
  landing_url: string;
  at: string; // ISO 时间
}

export interface StoredAttribution {
  visitor_id: string;
  first: TouchPoint;
  last: TouchPoint;
}

/** 匿名访客上报使用的扁平归因字段；提交 source 由 getSubmissionSource() 单独提供。 */
export interface AttributionPayload {
  visitor_id: string;
  first_touch_channel: string;
  first_touch_source: string;
  first_landing_url: string;
  first_touch_at: string;
  last_touch_channel: string;
  last_touch_source: string;
  channel_l1: string;
  channel_l2: string;
  is_paid: boolean;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
  click_id: string;
  referrer_url: string;
}

const REPORTED_ATTRIBUTION_KEY = 'fastgpt_reported_attribution';
let pendingAttributionReport: Promise<void> | undefined;

function getReportedAttributionSnapshot(): string {
  try {
    return window.localStorage.getItem(REPORTED_ATTRIBUTION_KEY) || '';
  } catch {
    return '';
  }
}

function saveReportedAttributionSnapshot(snapshot: string): void {
  try {
    window.localStorage.setItem(REPORTED_ATTRIBUTION_KEY, snapshot);
  } catch {
    /* ignore */
  }
}

// 域名关键词 → 来源名（取域名里命中的第一个）
const SEARCH_ENGINES: [string, string][] = [
  ['google.', 'Google'],
  ['bing.', 'Bing'],
  ['baidu.', '百度'],
  ['sogou.', '搜狗'],
  ['so.com', '360搜索'],
  ['yandex.', 'Yandex'],
  ['duckduckgo.', 'DuckDuckGo'],
  ['ecosia.', 'Ecosia']
];

const AI_PLATFORMS: [string, string][] = [
  ['chatgpt.com', 'ChatGPT'],
  ['chat.openai.com', 'ChatGPT'],
  ['openai.com', 'ChatGPT'],
  ['doubao.com', '豆包'],
  ['deepseek.com', 'DeepSeek'],
  ['gemini.google.com', 'Gemini'],
  ['bard.google.com', 'Gemini'],
  ['perplexity.ai', 'Perplexity'],
  ['kimi.com', 'Kimi'],
  ['moonshot.cn', 'Kimi'],
  ['copilot.microsoft.com', 'Copilot'],
  ['tongyi.', '通义千问'],
  ['qianwen', '通义千问'],
  ['yiyan.baidu.com', '文心一言'],
  ['metaso.cn', '秘塔'],
  ['grok.com', 'Grok'],
  ['claude.ai', 'Claude']
];

const SOCIAL: [string, string][] = [
  ['zhihu.com', '知乎'],
  ['bilibili.com', 'B站'],
  ['xiaohongshu.com', '小红书'],
  ['xhslink.com', '小红书'],
  ['weibo.c', '微博'],
  ['linkedin.com', 'LinkedIn'],
  ['twitter.com', 'X'],
  ['x.com', 'X'],
  ['facebook.com', 'Facebook'],
  ['youtube.com', 'YouTube'],
  ['douyin.com', '抖音'],
  ['weixin', '微信'],
  ['wechat', '微信']
];

function matchDomain(host: string, table: [string, string][]): string | null {
  for (const [needle, name] of table) {
    if (host.includes(needle)) return name;
  }
  return null;
}

function buildLabel(l1: ChannelL1, l2: string): string {
  return l2 ? `${l1} · ${l2}` : l1;
}

function getParamCaseInsensitive(params: URLSearchParams, name: string): string {
  const direct = params.get(name);
  if (direct) return direct;
  const target = name.toLowerCase();
  for (const [key, value] of params.entries()) {
    if (key.toLowerCase() === target && value) return value;
  }
  return '';
}

interface ClickIdSignal {
  click_id: string;
  channel_l1: ChannelL1;
  channel_l2: string;
}

function resolveClickIdSignal(params: URLSearchParams): ClickIdSignal | null {
  const gclid = getParamCaseInsensitive(params, 'gclid');
  if (gclid) return { click_id: gclid, channel_l1: 'paid_search', channel_l2: 'Google Ads' };
  const msclkid = getParamCaseInsensitive(params, 'msclkid');
  if (msclkid) return { click_id: msclkid, channel_l1: 'paid_search', channel_l2: 'Bing Ads' };
  const bdVid = getParamCaseInsensitive(params, 'bd_vid');
  if (bdVid) return { click_id: bdVid, channel_l1: 'paid_search', channel_l2: '百度 SEM' };
  const ttclid = getParamCaseInsensitive(params, 'ttclid');
  if (ttclid) return { click_id: ttclid, channel_l1: 'paid_feed', channel_l2: '巨量引擎' };
  return null;
}

/**
 * 五段降级判定。输入当前访问的 query string 和 referrer，输出归一化渠道。
 */
export function classifyVisit(input: {
  search: string;
  referrer: string;
  landingUrl: string;
  now: string;
}): TouchPoint {
  const params = new URLSearchParams(input.search || '');
  const utm_source = params.get('utm_source') || '';
  const utm_medium = (params.get('utm_medium') || '').toLowerCase();
  const utm_campaign = params.get('utm_campaign') || '';
  const utm_term = params.get('utm_term') || '';
  const utm_content = params.get('utm_content') || '';

  const clickSignal = resolveClickIdSignal(params);
  const click_id = clickSignal?.click_id || '';

  const base = {
    utm_source,
    utm_medium,
    utm_campaign,
    utm_term,
    utm_content,
    click_id,
    referrer: input.referrer ? canonicalizeUrl(input.referrer) : '',
    landing_url: canonicalizeUrl(input.landingUrl),
    at: input.now
  };

  const make = (l1: ChannelL1, l2: string, is_paid: boolean): TouchPoint => ({
    channel_l1: l1,
    channel_l2: l2,
    is_paid,
    label: buildLabel(l1, l2),
    ...base
  });

  // ① 显式可识别的 utm_medium 优先级最高
  if (utm_medium) {
    const l2 = utm_source || clickSignal?.channel_l2 || '(unknown)';
    if (/cpc|ppc|paid|sem|cpm|adwords/.test(utm_medium)) {
      return make('paid_search', l2, true);
    }
    if (/feed|display|banner/.test(utm_medium)) {
      return make('paid_feed', l2, true);
    }
    if (/social/.test(utm_medium)) {
      return make('paid_social', l2, true);
    }
    if (/email|edm|newsletter/.test(utm_medium)) {
      return make('owned', l2, false);
    }
    if (/affiliate|partner|referral/.test(utm_medium)) {
      return make('referral', l2, false);
    }
  }

  // ② 广告 Click ID 优先于缺少或未识别 utm_medium 的兜底判定，避免 msclkid/gclid 误归自然搜索
  if (clickSignal) {
    return make(clickSignal.channel_l1, utm_source || clickSignal.channel_l2, true);
  }

  // ③ 带 UTM 但 medium 缺失/未知：按 source 是不是搜索引擎兜底
  if (utm_source || utm_medium) {
    const l2 = utm_source || '(unknown)';
    if (matchDomain(utm_source.toLowerCase(), SEARCH_ENGINES)) {
      return make('organic_search', l2, false);
    }
    return make('referral', l2, false);
  }

  // ④ HTTP Referrer 分类
  const ref = (input.referrer || '').toLowerCase();
  if (ref) {
    let host = '';
    try {
      host = new URL(input.referrer).hostname.toLowerCase();
    } catch {
      host = ref;
    }
    // 同站跳转不算来源（站内导航）——交由调用方过滤，这里只判外域信号
    const ai = matchDomain(host, AI_PLATFORMS);
    if (ai) return make('llm', ai, false);
    const se = matchDomain(host, SEARCH_ENGINES);
    if (se) return make('organic_search', se, false);
    const so = matchDomain(host, SOCIAL);
    if (so) return make('organic_social', so, false);
    return make('referral', host, false);
  }

  // ④ 兜底 Direct
  return make('direct', '', false);
}

function isInternalReferrer(referrer: string): boolean {
  try {
    const referrerUrl = new URL(referrer);
    if (referrerUrl.origin === window.location.origin) return true;
    const decision = resolveCookieDomain(getConfiguredCookieDomain(), window.location.hostname);
    if (decision.scope !== 'shared') return false;
    const referrerHost = referrerUrl.hostname.toLowerCase();
    return (
      referrerHost === decision.normalizedDomain ||
      referrerHost.endsWith(`.${decision.normalizedDomain}`)
    );
  } catch {
    return false;
  }
}

// A document referrer describes its entry, not later client-side navigations.
let trackedDocument: Document | null = null;

function loadStoredAttribution(): StoredAttribution | null {
  const result = loadAttributionSnapshot(getStorageOptions());
  return result.value;
}

/** Remove all attribution state from both Cookie scopes and legacy compatibility storage. */
export function clearAttribution(): void {
  clearStoredAttribution(getStorageOptions());
  resetGeneratedVisitorId();
  trackedDocument = null;
}

/** Return the current bounded storage channel and internal reason code. */
export function getAttributionStorageStatus(): AttributionStorageStatusSnapshot {
  return getStoredAttributionStatus();
}

/**
 * 每次页面加载调用：首访写 first_touch（永不变），每访更新 last_touch（Direct 不覆盖）。
 * 同站 referrer 视为站内导航，按 Direct 处理（不污染 last_touch）。
 */
export function trackVisit(): void {
  if (typeof window === 'undefined') return;
  try {
    const visitor_id = getVisitorId();
    const now = new Date().toISOString();
    let referrer = trackedDocument === document ? '' : document.referrer || '';
    // 站内跳转：referrer 与当前同 origin → 当作无来源，避免把站内点击记成 Referral
    try {
      if (referrer && isInternalReferrer(referrer)) {
        referrer = '';
      }
    } catch {
      /* ignore */
    }

    const current = classifyVisit({
      search: window.location.search,
      referrer,
      landingUrl: window.location.href,
      now
    });

    const stored = loadStoredAttribution();

    // first_touch：只在第一次写入
    const first = stored?.first ?? current;

    // last_touch：Last Non-Direct Click —— 非 Direct 才更新；Direct 不覆盖已有
    let last = stored?.last ?? current;
    if (current.channel_l1 !== 'direct') last = current;

    const next: StoredAttribution = { visitor_id, first, last };
    const saved = saveAttributionSnapshot(next, getStorageOptions());
    if (saved.value) trackedDocument = document;
  } catch {
    /* 归因失败绝不影响页面 */
  }
}

/** 取匿名访客上报的扁平归因字段；提交 source 由 getSubmissionSource() 单独提供。 */
export function getAttributionPayload(): AttributionPayload {
  const empty: AttributionPayload = {
    visitor_id: '',
    first_touch_channel: '',
    first_touch_source: '',
    first_landing_url: '',
    first_touch_at: '',
    last_touch_channel: '',
    last_touch_source: '',
    channel_l1: '',
    channel_l2: '',
    is_paid: false,
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    utm_term: '',
    utm_content: '',
    click_id: '',
    referrer_url: ''
  };
  if (typeof window === 'undefined') return empty;

  const stored = loadStoredAttribution();
  const visitor_id = getVisitorId();
  if (!stored) return { ...empty, visitor_id };

  const { first, last } = stored;
  return {
    visitor_id,
    first_touch_channel: first.label,
    first_touch_source: first.channel_l2 || first.channel_l1,
    first_landing_url: first.landing_url,
    first_touch_at: first.at,
    last_touch_channel: last.label,
    last_touch_source: last.channel_l2 || last.channel_l1,
    // 主归因（看源头不看落点）取首次触点
    channel_l1: first.channel_l1,
    channel_l2: first.channel_l2,
    is_paid: first.is_paid,
    utm_source: first.utm_source,
    utm_medium: first.utm_medium,
    utm_campaign: first.utm_campaign,
    utm_term: first.utm_term,
    utm_content: first.utm_content,
    click_id: first.click_id,
    referrer_url: first.referrer
  };
}

/** Prefer the current landing source, then the submission surface's default. */
export function getSubmissionSource(fallbackSource = DEFAULT_ATTRIBUTION_SOURCE): string {
  const source =
    typeof window === 'undefined'
      ? ''
      : new URLSearchParams(window.location.search).get('source')?.trim();
  return (source || fallbackSource.trim() || DEFAULT_ATTRIBUTION_SOURCE).slice(0, 128);
}

/**
 * Last-touch utm fallback snapshot for ads landing page forms (fills gaps when
 * the URL lacks parameters); returns null without stored attribution.
 * Unlike getAttributionPayload this reads last_touch instead of first_touch.
 */
export function getLastTouchUtmSnapshot(): AdsUtmParams | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = loadStoredAttribution();
    if (!stored) return null;
    const { utm_source, utm_medium, utm_campaign, utm_term, utm_content } = stored.last;
    return { utm_source, utm_medium, utm_campaign, utm_term, utm_content };
  } catch {
    return null;
  }
}

/** Normalize a relative page pathname (or same-origin URL) for CRM source_page_path. */
export function normalizeSourcePagePath(value: string | null | undefined): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return '';
  let candidate = trimmed;
  if (/^https?:\/\//i.test(candidate)) {
    try {
      candidate = new URL(candidate).pathname;
    } catch {
      return '';
    }
  }
  candidate = candidate.split('?')[0].split('#')[0].trim();
  if (!candidate.startsWith('/') || candidate.startsWith('//')) return '';
  return candidate.slice(0, 2048);
}

const CONTACT_ROUTE_PATTERN = /(?:^|\/)contact(?:\/embed)?\/?$/i;
const TRUSTED_DOCS_REFERRER_HOSTS = new Set([
  'doc.fastgpt.cn',
  'doc.fastgpt.io',
  'doc.fastgpt.in',
  'doc.tryfastgpt.ai'
]);

function extractPathFromEntryPageUrl(entryPageUrl: string | undefined): string {
  if (!entryPageUrl) return '';
  const separatorIndex = entryPageUrl.indexOf('｜');
  const candidate = separatorIndex === -1 ? entryPageUrl : entryPageUrl.slice(separatorIndex + 1);
  return normalizeSourcePagePath(candidate);
}

/**
 * Resolve the submitting trigger page path for CRM `source_page_path`:
 * - In-page modal triggers record the page where the user opened the dialog.
 * - Standalone `/contact` and `/contact/embed` submissions (including iframe embeds that render
 *   `ContactForm` with `variant="modal"` and no `entryPageUrl`) prefer the forwarded
 *   `source_page_path` query param (or non-contact referrer from the same origin or trusted docs
 *   hosts when a non-root path is preserved), falling back to the current pathname.
 */
export function resolveSubmissionSourcePagePath(options?: {
  variant?: 'modal' | 'page';
  entryPageUrl?: string;
}): string {
  if (typeof window === 'undefined') return '';
  const currentPath = normalizeSourcePagePath(window.location.pathname) || '/';

  if (options?.variant === 'modal') {
    const capturedPath = extractPathFromEntryPageUrl(options.entryPageUrl);
    if (capturedPath) return capturedPath;
    if (!CONTACT_ROUTE_PATTERN.test(currentPath)) {
      return currentPath;
    }
  }

  const forwarded = normalizeSourcePagePath(
    new URLSearchParams(window.location.search).get('source_page_path')
  );
  if (forwarded && !CONTACT_ROUTE_PATTERN.test(forwarded)) return forwarded;

  if (CONTACT_ROUTE_PATTERN.test(currentPath) && typeof document !== 'undefined' && document.referrer) {
    try {
      const refUrl = new URL(document.referrer);
      const isSameOrigin = refUrl.origin === window.location.origin;
      const isTrustedDocsHost =
        (refUrl.protocol === 'https:' || refUrl.protocol === 'http:') &&
        TRUSTED_DOCS_REFERRER_HOSTS.has(refUrl.hostname.toLowerCase());
      if (isSameOrigin || isTrustedDocsHost) {
        const refPath = normalizeSourcePagePath(refUrl.pathname);
        if (
          refPath &&
          !CONTACT_ROUTE_PATTERN.test(refPath) &&
          (isSameOrigin || refPath !== '/')
        ) {
          return refPath;
        }
      }
    } catch {
      /* ignore invalid referrer */
    }
  }

  return currentPath;
}

export interface LeadAttributionSnapshotFields {
  first_landing_url: string;
  first_touch_channel: string;
  first_touch_source: string;
  first_touch_at: string;
  last_touch_channel: string;
  last_touch_source: string;
  channel_l1: string;
  channel_l2: string;
  is_paid: boolean;
  click_id: string;
  referrer_url: string;
}

// ContactFormSubmitRequest counts Unicode code points and has tighter limits than visitor storage.
function limitCrmText(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : Array.from(value).slice(0, maxLength).join('');
}

/** Read bounded first/last-touch attribution snapshot fields for `/contacts/submit`. */
export function getLeadAttributionSnapshot(): LeadAttributionSnapshotFields {
  const payload = getAttributionPayload();
  return {
    first_landing_url: limitCrmText(payload.first_landing_url, 2048),
    first_touch_channel: limitCrmText(payload.first_touch_channel, 120),
    first_touch_source: limitCrmText(payload.first_touch_source, 80),
    first_touch_at: limitCrmText(payload.first_touch_at, 40),
    last_touch_channel: limitCrmText(payload.last_touch_channel, 120),
    last_touch_source: limitCrmText(payload.last_touch_source, 80),
    channel_l1: limitCrmText(payload.channel_l1, 30),
    channel_l2: limitCrmText(payload.channel_l2, 80),
    is_paid: Boolean(payload.is_paid),
    // A partial ID could attribute the lead to a different click.
    click_id: Array.from(payload.click_id).length <= 200 ? payload.click_id : '',
    referrer_url: limitCrmText(payload.referrer_url, 2048)
  };
}

export interface ContactSubmissionAttributionFields extends LeadAttributionSnapshotFields {
  source_page_path: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
}

/**
 * Assemble full lead attribution fields for `ContactForm` submissions to `/contacts/submit`.
 * URL UTM parameters win per field, falling back to stored last-touch, then first-touch.
 */
export function buildContactAttributionFields(options?: {
  variant?: 'modal' | 'page';
  entryPageUrl?: string;
  storedUtm?: AdsUtmParams | null;
}): ContactSubmissionAttributionFields {
  const snapshot = getLeadAttributionSnapshot();
  const payload = getAttributionPayload();
  const params =
    typeof window === 'undefined'
      ? new URLSearchParams()
      : new URLSearchParams(window.location.search);
  const storedUtm = options?.storedUtm ?? getLastTouchUtmSnapshot();
  const pickUtm = (
    key: keyof AdsUtmParams,
    cap: number
  ): string =>
    (
      params.get(key)?.trim() ||
      storedUtm?.[key]?.trim() ||
      payload[key]?.trim() ||
      ''
    ).slice(0, cap);

  return {
    ...snapshot,
    source_page_path: resolveSubmissionSourcePagePath({
      variant: options?.variant,
      entryPageUrl: options?.entryPageUrl
    }),
    utm_source: pickUtm('utm_source', 128),
    utm_medium: pickUtm('utm_medium', 128),
    utm_campaign: pickUtm('utm_campaign', 256),
    utm_term: pickUtm('utm_term', 256),
    utm_content: pickUtm('utm_content', 256)
  };
}

/** Submit anonymous attribution to CRM after the local browser snapshot changes. */
export function reportAnonymousAttribution(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (pendingAttributionReport) return pendingAttributionReport;

  const crmApiUrl = process.env.NEXT_PUBLIC_CRM_API_URL?.trim().replace(/\/$/, '');
  if (!crmApiUrl) return Promise.resolve();

  pendingAttributionReport = (async () => {
    try {
      trackVisit();
      const attribution = getAttributionPayload();
      if (!attribution.visitor_id) return;

      const attributionSnapshot = JSON.stringify(attribution);
      if (getReportedAttributionSnapshot() === attributionSnapshot) return;

      const response = await fetchWithTimeout(`${crmApiUrl}/visitors/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          locale: document.documentElement.lang || 'zh',
          ...attribution
        })
      });

      if (response.ok) {
        saveReportedAttributionSnapshot(attributionSnapshot);
      }
    } catch {
      /* ignore */
    }
  })().finally(() => {
    pendingAttributionReport = undefined;
  });

  return pendingAttributionReport;
}
