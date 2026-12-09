import categorySlugsManifest from './category-slugs.json';
import { getFaqData, resolveFaqLocale, type FaqContentLocale, type FaqItem } from './index';

export interface FaqCategoryInfo {
  slug: string;
  label: string;
  count: number;
  availableLocales: readonly FaqContentLocale[];
}

export interface FaqCategoryDetail extends FaqCategoryInfo {
  items: [string, FaqItem][];
}

const labelToSlug = new Map<string, string>();
const slugToLabels = new Map<
  string,
  { zh?: string; en?: string; availableLocales: readonly FaqContentLocale[] }
>();

for (const [slug, labels] of Object.entries(categorySlugsManifest.bilingual)) {
  labelToSlug.set(labels.zh, slug);
  labelToSlug.set(labels.en, slug);
  slugToLabels.set(slug, { zh: labels.zh, en: labels.en, availableLocales: ['en', 'zh'] });
}

for (const [slug, zhLabel] of Object.entries(categorySlugsManifest.zhOnly)) {
  labelToSlug.set(zhLabel, slug);
  slugToLabels.set(slug, { zh: zhLabel, availableLocales: ['zh'] });
}

/** Map a runtime FAQ category label to its deterministic ASCII route slug. */
export function getFaqCategorySlug(categoryLabel: string): string {
  const slug = labelToSlug.get(categoryLabel);
  if (!slug) {
    throw new Error(`Unmapped FAQ category label: ${categoryLabel}`);
  }
  return slug;
}

const categoriesByLocale = new Map<FaqContentLocale, FaqCategoryDetail[]>();

function buildLocaleCategories(locale: FaqContentLocale): FaqCategoryDetail[] {
  const grouped = new Map<string, { label: string; items: [string, FaqItem][] }>();
  for (const entry of Object.entries(getFaqData(locale))) {
    const label = entry[1].Category;
    const slug = getFaqCategorySlug(label);
    const bucket = grouped.get(slug) || { label, items: [] };
    bucket.items.push(entry);
    grouped.set(slug, bucket);
  }

  return Array.from(grouped.entries())
    .map(([slug, { label, items }]) => {
      const meta = slugToLabels.get(slug);
      return {
        slug,
        label,
        count: items.length,
        availableLocales: meta?.availableLocales ?? [locale],
        items
      };
    })
    .sort((left, right) => right.count - left.count || left.slug.localeCompare(right.slug));
}

function getLocaleCategoryDetails(lang: string): FaqCategoryDetail[] {
  const locale = resolveFaqLocale(lang);
  let cached = categoriesByLocale.get(locale);
  if (!cached) {
    cached = buildLocaleCategories(locale);
    categoriesByLocale.set(locale, cached);
  }
  return cached;
}

/** Return summary metadata for all published FAQ category hubs in the given locale. */
export function getFaqCategories(lang: string): FaqCategoryInfo[] {
  return getLocaleCategoryDetails(lang).map(({ slug, label, count, availableLocales }) => ({
    slug,
    label,
    count,
    availableLocales
  }));
}

/** Return the ordered list of published FAQ category slugs for static generation. */
export function getFaqCategorySlugs(lang: string): string[] {
  return getLocaleCategoryDetails(lang).map((category) => category.slug);
}

/** Look up a published FAQ category hub and all its FAQ items by slug and locale. */
export function getFaqCategoryBySlug(slug: string, lang: string): FaqCategoryDetail | undefined {
  return getLocaleCategoryDetails(lang).find((category) => category.slug === slug);
}
