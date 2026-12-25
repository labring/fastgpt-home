const CONSULT_SOURCE_LABELS: Record<string, string> = {
  home_nav_consult: '首页-顶部商务咨询',
  home_nav_mobile_menu_consult: '首页-移动端菜单商务咨询',
  home_hero_consult: '首页-Banner商务咨询',
  home_solutions_consult: '首页-解决方案商务咨询',
  home_bottom_consult: '首页-底部商务咨询',
  content_article_body_consult: '内容正文-商务咨询',
  blog_article_sidebar_consult: '博客文章-侧栏商务咨询',
  industry_article_sidebar_consult: '行业文章-侧栏商务咨询',
  learning_center_hero_consult: '学习中心-顶部商务咨询',
  learning_center_cta_consult: '学习中心-底部商务咨询',
  tech_article_sidebar_consult: '技术文章-侧栏商务咨询',
  guide_article_sidebar_consult: '指南文章-侧栏商务咨询',
  faq_detail_sidebar_consult: 'FAQ详情-侧栏商务咨询',
  price_cloud_custom: '价格页-云服务定制版商务咨询',
  price_self_commercial: '价格页-私有化商业版商务咨询',
  benchmark_hero_consult: '评测页-首屏商务咨询',
  benchmark_bottom_consult: '评测页-底部商务咨询',
  benchmark_compare_hero_consult: '对比页-顶部商务咨询',
  benchmark_compare_bottom_consult: '对比页-底部商务咨询',
  enterprise_footer_consult: '企业版页面-底部商务咨询',
  home_hero: '案例中心-首页 Banner 商务咨询',
  home_bottom: '案例中心-首页底部商务咨询',
  navbar_poc: '案例中心-顶部商务咨询',
  customers_hero: '案例详情-顶部商务咨询',
  customers_sidebar: '案例详情-侧边栏商务咨询',
  customers_bottom: '案例详情-底部商务咨询',
  empty_state: '案例中心-空状态商务咨询'
};

export type RybbitConsultCapture = {
  source: string;
  entryPageUrl: string;
  sourceId?: string;
};

export function resolveDefaultConsultationTopic(sourceId?: string): string {
  const normalized = sourceId?.trim();
  if (!normalized) return '';
  if (normalized.startsWith('price_self_')) {
    return '私有化部署';
  }
  if (normalized.startsWith('price_cloud_')) {
    return 'SaaS 版';
  }
  return '';
}

export function getCurrentCanonicalPageUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const url = new URL(window.location.href);
    return `${url.origin}${url.pathname}`;
  } catch {
    return '';
  }
}

export function getRedirectedConsultCapture(sourcePagePath: string) {
  const id = new URLSearchParams(window.location.search).get('consult_entry');
  if (!id || !Object.hasOwn(CONSULT_SOURCE_LABELS, id)) return;
  return createRybbitConsultCapture(id, window.location.origin + sourcePagePath);
}

export function createRybbitConsultCapture(
  sourceId: string,
  pageUrl = getCurrentCanonicalPageUrl()
): RybbitConsultCapture {
  const source = CONSULT_SOURCE_LABELS[sourceId] || '其他页面-商务咨询';
  return {
    source,
    entryPageUrl: `${source}｜${pageUrl}`,
    sourceId
  };
}
