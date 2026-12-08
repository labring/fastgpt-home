import { Metadata } from 'next';
import { localeMap, supportedLocaleCodes } from '@/lib/locales';

export { localeMap };

/**
 * Generate canonical URL and hreflang alternates for a given page.
 * Includes x-default pointing to the English version.
 * @param lang - current language code
 * @param path - page path without lang prefix, e.g. '' for home, '/enterprise', '/price'
 */
export function getAlternates(
  lang: string,
  path: string = '',
  availableLocales: readonly string[] = supportedLocaleCodes
): Metadata['alternates'] {
  const baseUrl = process.env.NEXT_PUBLIC_HOME_URL || 'https://fastgpt.io';

  // Canonical should always include the language prefix to avoid duplicate content
  // This ensures each language version has a unique canonical URL
  const canonicalPath = `/${lang}${path}`;
  const canonicalUrl = `${baseUrl}${canonicalPath}`;

  const languages = availableLocales.reduce(
    (acc, locale) => {
      acc[locale] = `${baseUrl}/${locale}${path}`;
      return acc;
    },
    {} as Record<string, string>
  );

  // Simplified Chinese pages ship as `lang="zh-CN"` at /zh. Search engines
  // match the more specific `zh-CN` / `zh-Hans` tags first, so advertise all
  // three; without them the .cn site loses zh-Hans queries to the .io domain.
  if (languages.zh) {
    languages['zh-CN'] = languages.zh;
    languages['zh-Hans'] = languages.zh;
  }

  // x-default is the fallback for unmatched languages. The .io build defaults
  // to English; the .cn build is Simplified-Chinese-only, so it points at its
  // own /zh page instead of forwarding unmatched visitors to fastgpt.io.
  // NEXT_PUBLIC_XDEFAULT_URL overrides both.
  const isCnSite = baseUrl.includes('.cn');
  languages['x-default'] =
    process.env.NEXT_PUBLIC_XDEFAULT_URL ||
    (isCnSite ? `${baseUrl}/zh${path}` : `${baseUrl}/en${path}`);

  return {
    canonical: canonicalUrl,
    languages
  };
}
