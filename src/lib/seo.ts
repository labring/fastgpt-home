import { Metadata } from 'next';
import type { CompareLocale } from '@/content/competitor';
import { localeMap, supportedLocaleCodes } from '@/lib/locales';
import { getLocaleHreflang, getOwnedLocaleUrl } from '@/lib/siteRouting';

export { localeMap };

/**
 * Emit generic `zh` and `zh-Hans` aliases alongside `zh-CN` whenever a Simplified Chinese
 * canonical URL is present so Chinese browsers/crawlers match `fastgpt.cn` instead of falling
 * back to `x-default`. Traditional Chinese (`zh-Hant`) remains explicitly mapped to `fastgpt.io`.
 */
export function expandChineseHreflangAliases(
  languages: Record<string, string>
): Record<string, string> {
  if (!languages['zh-CN']) return languages;
  const chineseUrl = languages['zh-CN'];
  return {
    ...languages,
    zh: chineseUrl,
    'zh-Hans': chineseUrl
  };
}

export function getRobotsPolicy(index: boolean, follow = true): Metadata['robots'] {
  return { index, follow };
}

export function getCompareCanonicalUrl(locale: CompareLocale, slug: string) {
  return getOwnedLocaleUrl(locale, `/compare/${slug}`);
}

export function getCompareAlternates(locale: CompareLocale, slug: string): Metadata['alternates'] {
  const canonical = getCompareCanonicalUrl(locale, slug);
  const englishUrl = getOwnedLocaleUrl('en', `/compare/${slug}`);
  const chineseUrl = getOwnedLocaleUrl('zh', `/compare/${slug}`);

  return {
    canonical,
    languages: expandChineseHreflangAliases({
      en: englishUrl,
      'zh-CN': chineseUrl,
      'x-default': englishUrl
    })
  };
}

export function getCompareHubCanonicalUrl(locale: CompareLocale) {
  return getOwnedLocaleUrl(locale, '/compare');
}

export function getCompareHubAlternates(locale: CompareLocale): Metadata['alternates'] {
  const canonical = getCompareHubCanonicalUrl(locale);
  const englishUrl = getOwnedLocaleUrl('en', '/compare');
  const chineseUrl = getOwnedLocaleUrl('zh', '/compare');

  return {
    canonical,
    languages: expandChineseHreflangAliases({
      en: englishUrl,
      'zh-CN': chineseUrl,
      'x-default': englishUrl
    })
  };
}
/**
 * Generate cross-domain canonical and hreflang metadata for a page.
 * @param lang - current language code
 * @param path - page path without a locale prefix
 */
export function getAlternates(
  lang: string,
  path: string = '',
  availableLocales: readonly string[] = supportedLocaleCodes
): Metadata['alternates'] {
  const canonicalUrl = getOwnedLocaleUrl(lang, path);
  const languages = availableLocales.reduce((acc, locale) => {
    acc[getLocaleHreflang(locale)] = getOwnedLocaleUrl(locale, path);
    return acc;
  }, {} as Record<string, string>);

  if (availableLocales.includes('en')) {
    languages['x-default'] = getOwnedLocaleUrl('en', path);
  }

  return {
    canonical: canonicalUrl,
    languages: expandChineseHreflangAliases(languages)
  };
}
