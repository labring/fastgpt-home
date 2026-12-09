import { getFaqCategorySlugs } from '@/faq/categories';
import { defaultLocale } from '@/lib/i18n';

export { default, generateMetadata } from '@/app/[lang]/faq/category/[slug]/page';

export async function generateStaticParams() {
  return getFaqCategorySlugs(defaultLocale).map((slug) => ({ slug }));
}

export const dynamicParams = false;
