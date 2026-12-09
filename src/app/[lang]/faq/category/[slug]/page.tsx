import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { faqContentLocaleCodes, resolveFaqLocale } from '@/faq';
import { getFaqCategories, getFaqCategoryBySlug, getFaqCategorySlugs } from '@/faq/categories';
import { defaultLocale, getDictionary } from '@/lib/i18n';
import {
  getFaqCategoryAlternates,
  getFaqCategoryLanguageSwitchPaths
} from '@/lib/faqSeo';
import { getFaqCategoryPath, getFaqPath } from '@/lib/localizedRoutes';
import { getRobotsPolicy, localeMap } from '@/lib/seo';
import {
  currentSiteBaseUrl,
  getBuildLocaleCodes,
  getOwnedFaqCategoryUrl,
  getOwnedFaqUrl,
  getOwnedLocaleUrl
} from '@/lib/siteRouting';
import FAQCard from '@/components/faq/FAQCard';
import Navbar from '@/components/home/Navbar';
import HomeThemeFix from '@/components/home/HomeThemeFix';
import GradientBlobs from '@/components/home/GradientBlobs';
import { BreadcrumbJsonLd, FAQJsonLd } from '@/components/JsonLd';

export default async function FAQCategoryPage({
  params
}: {
  params: Promise<{ lang?: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const langName = lang || defaultLocale;
  const faqLangName = resolveFaqLocale(langName);
  const dict = await getDictionary(faqLangName);

  const category = getFaqCategoryBySlug(slug, faqLangName);
  if (!category) notFound();

  const allCategories = getFaqCategories(faqLangName);
  const isZh = faqLangName === 'zh';
  const countSubtitle = isZh
    ? `共收录 ${category.count} 个关于「${category.label}」的常见问题解答`
    : `${category.count} frequently asked questions about ${category.label}`;
  const faqSchemaItems = category.items.slice(0, 10).map(([, item]) => ({
    question: item.Question,
    answer: item.Answers
  }));

  return (
    <div className="home overflow-x-hidden">
      <BreadcrumbJsonLd
        items={[
          { name: dict.JsonLd.breadcrumbHome, url: getOwnedLocaleUrl(langName) },
          { name: dict.FAQ?.title || 'FAQ', url: getOwnedFaqUrl(langName) },
          { name: category.label, url: getOwnedFaqCategoryUrl(langName, category.slug) }
        ]}
      />
      <FAQJsonLd items={faqSchemaItems} />
      <HomeThemeFix />
      <Navbar
        links={dict.links}
        t={dict.Home.navCta}
        locale={langName}
        publishedLocales={category.availableLocales}
        languageSwitchPaths={getFaqCategoryLanguageSwitchPaths(
          category.slug,
          category.availableLocales
        )}
      />
      <main className="relative px-[16px] pb-[80px] md:px-[32px]">
        <div className="pointer-events-none mx-auto relative container">
          <GradientBlobs />
        </div>

        <div
          className="relative mx-auto max-w-[min(92vw,1340px)] pt-[128px] md:max-w-[min(85vw,1340px)] md:pt-[160px]"
          style={{ zIndex: 1 }}
        >
          <a
            href={getFaqPath(langName)}
            className="group mb-8 inline-flex items-center gap-2 text-[14px] font-medium text-slate-500 transition-colors hover:text-[#020617]"
          >
            <ArrowLeft
              className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span>{dict.FAQ?.backToList || (isZh ? '返回全部 FAQ' : 'Back to FAQ')}</span>
          </a>

          <header className="mb-10">
            <p className="mb-3 text-[12px] font-medium uppercase tracking-wide text-slate-500">
              {dict.FAQ?.title || 'FAQ'}
            </p>
            <h1 className="m-0 text-[32px] font-semibold leading-[40px] tracking-[-0.64px] text-[#020617] md:text-[48px] md:leading-[58px] md:tracking-[-1.2px]">
              {category.label}
            </h1>
            <p className="mt-3 text-[16px] leading-[26px] text-slate-600">{countSubtitle}</p>
          </header>

          <nav
            aria-label={dict.FAQ?.filterByCategory || (isZh ? '其他分类' : 'FAQ categories')}
            className="mb-12 flex flex-wrap gap-2 border-b border-slate-200/80 pb-8"
          >
            <a
              href={getFaqPath(langName)}
              className="inline-flex items-center rounded-full border border-slate-200 bg-white/80 px-3.5 py-1.5 text-[13px] leading-5 text-slate-600 transition-colors hover:border-slate-300 hover:text-[#020617]"
            >
              {dict.FAQ?.allCategories || (isZh ? '全部分类' : 'All Categories')}
            </a>
            {allCategories.map((item) => {
              const active = item.slug === category.slug;
              return (
                <a
                  key={item.slug}
                  href={getFaqCategoryPath(langName, item.slug)}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'inline-flex items-center gap-1.5 rounded-full border border-slate-900 bg-slate-900 px-3.5 py-1.5 text-[13px] font-medium leading-5 text-white'
                      : 'inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-3.5 py-1.5 text-[13px] leading-5 text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-[#020617]'
                  }
                >
                  <span>{item.label}</span>
                  <span className={active ? 'text-[12px] text-slate-300' : 'text-[12px] text-slate-400'}>
                    {item.count}
                  </span>
                </a>
              );
            })}
          </nav>

          <div className="grid grid-cols-1 gap-x-[80px] gap-y-[64px] sm:grid-cols-2 lg:grid-cols-3">
            {category.items.map(([id, item]) => (
              <FAQCard
                key={id}
                id={id}
                data={{
                  Category: item.Category,
                  Question: item.Question,
                  Answers: item.Answers.substring(0, 120)
                }}
                langName={langName}
                locale={dict.FAQ}
                headingLevel="h2"
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export async function generateStaticParams() {
  const localizedFaqLocales = getBuildLocaleCodes().filter((lang) =>
    faqContentLocaleCodes.includes(lang as (typeof faqContentLocaleCodes)[number])
  );
  if (!localizedFaqLocales.length) {
    return getFaqCategorySlugs(defaultLocale).map((slug) => ({ lang: defaultLocale, slug }));
  }
  return localizedFaqLocales.flatMap((lang) =>
    getFaqCategorySlugs(lang).map((slug) => ({ lang, slug }))
  );
}

export const dynamicParams = false;

export async function generateMetadata({
  params
}: {
  params: Promise<{ lang?: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const langName = lang || defaultLocale;
  const faqLangName = resolveFaqLocale(langName);
  const category = getFaqCategoryBySlug(slug, faqLangName);
  const baseUrl = currentSiteBaseUrl;
  const socialImageUrl = `${baseUrl}/faq-social-preview.png`;

  if (!category) {
    return {
      title: 'FAQ Category Not Found',
      description: 'The requested FAQ category could not be found.',
      robots: getRobotsPolicy(false, false)
    };
  }

  const isZh = faqLangName === 'zh';
  const title = isZh
    ? `${category.label} - FastGPT 常见问题解答`
    : `${category.label} - FastGPT FAQ`;
  const description = isZh
    ? `浏览 FastGPT「${category.label}」分类下的 ${category.count} 篇常见问题解答与实践说明。`
    : `Browse ${category.count} FastGPT frequently asked questions on ${category.label}.`;

  return {
    title,
    description,
    alternates: getFaqCategoryAlternates(faqLangName, category.slug, category.availableLocales),
    robots: getRobotsPolicy(!lang || faqLangName !== langName),
    openGraph: {
      title,
      description,
      type: 'website',
      locale: localeMap[faqLangName] || 'en_US',
      images: [
        {
          url: socialImageUrl,
          width: 1200,
          height: 630,
          alt: title
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [socialImageUrl]
    }
  };
}
