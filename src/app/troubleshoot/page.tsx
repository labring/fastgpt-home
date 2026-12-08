import type { Metadata } from 'next';
import TechCenterPage from '@/components/tech-center/TechCenterPage';
import { TechCenterHubJsonLd } from '@/components/tech-center/TechCenterJsonLd';
import { getCategoryMetaForLocale, getTechEntriesForLocale } from '@/components/tech-center/data';
import { PAGE_SIZE } from '@/components/tech-center/constants';
import { toTechSearchEntry } from '@/components/tech-center/types';
import { getDictionary } from '@/lib/i18n';
import { getAlternates } from '@/lib/seo';
import { currentSiteVariant, getOwnedLocaleUrl } from '@/lib/siteRouting';

const TROUBLESHOOT_TITLE = 'FastGPT 故障排查与排错指南｜部署、模型、知识库与工作流问题解决';

function getTroubleshootDescription(count: number) {
  return `面向开发与运维人员的 FastGPT 故障排查中心，收录 ${count} 篇部署、升级、模型配置、知识库与工作流排错指南。`;
}

export default async function TroubleshootHubPage() {
  const locale = 'zh';
  const dict = await getDictionary(locale);
  const localeEntries = getTechEntriesForLocale(locale);
  const troubleshootEntries = localeEntries.filter((entry) => entry.category === 'troubleshoot');
  const initialEntries = troubleshootEntries.slice(0, PAGE_SIZE).map(toTechSearchEntry);
  const categoryMeta = getCategoryMetaForLocale(locale);
  const description = getTroubleshootDescription(troubleshootEntries.length);

  return (
    <>
      {troubleshootEntries.length > 0 && (
        <TechCenterHubJsonLd
          schema={dict.JsonLd}
          title={TROUBLESHOOT_TITLE}
          description={description}
          locale={locale}
          section={{ path: '/troubleshoot', name: '故障排查' }}
        />
      )}
      <TechCenterPage
        key="zh-troubleshoot"
        locale={locale}
        links={dict.links}
        navCta={dict.Home.navCta}
        footer={dict.Home.footer}
        initialEntries={initialEntries}
        initialPage={1}
        initialCategory="troubleshoot"
        sectionBasePath="/troubleshoot"
        sectionHeading={{
          eyebrow: 'FASTGPT / 故障排查',
          heroLineOne: '报错定位与根因排查，',
          heroLineTwo: '快速恢复线上服务。',
          intro: `收录 ${troubleshootEntries.length} 篇 FastGPT 故障排查指南，覆盖 Docker 与 K8s 部署、版本升级、模型接入、知识库检索与工作流执行异常。`,
          breadcrumbLabel: '故障排查',
          count: troubleshootEntries.length
        }}
        categoryMeta={categoryMeta}
        totalEntries={localeEntries.length}
        languageSwitchPaths={{
          zh: getOwnedLocaleUrl('zh', '/troubleshoot')
        }}
        searchIndexPath="/tech-center/search-index.json"
      />
    </>
  );
}

export function generateMetadata(): Metadata {
  const troubleshootEntries = getTechEntriesForLocale('zh').filter(
    (entry) => entry.category === 'troubleshoot'
  );
  const canonical = getOwnedLocaleUrl('zh', '/troubleshoot');
  const baseUrl = new URL(canonical).origin;
  const description = getTroubleshootDescription(troubleshootEntries.length);

  return {
    title: TROUBLESHOOT_TITLE,
    description,
    robots:
      currentSiteVariant === 'preview'
        ? { index: false, follow: false }
        : { index: true, follow: true },
    alternates: getAlternates('zh', '/troubleshoot', ['zh']),
    openGraph: {
      title: TROUBLESHOOT_TITLE,
      description,
      type: 'website',
      locale: 'zh_CN',
      url: canonical,
      images: [{ url: `${baseUrl}/opengraph-image.png` }]
    },
    twitter: {
      card: 'summary_large_image',
      title: TROUBLESHOOT_TITLE,
      description,
      images: [`${baseUrl}/twitter-image.png`]
    }
  };
}
