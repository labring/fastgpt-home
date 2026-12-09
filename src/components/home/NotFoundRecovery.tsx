'use client';

import { usePathname } from 'next/navigation';
import { localeNames, supportedLocaleCodes, type LocaleCode } from '@/lib/locales';
import { getOwnedLocaleUrl, isPreviewSite } from '@/lib/siteRouting';
import { getDefaultLocalePath } from '@/lib/localizedRoutes';
import {
  comparisonPublishedLocaleCodes,
  contactPublishedLocaleCodes,
  faqPublishedLocaleCodes,
  techPublishedLocaleCodes
} from '@/lib/publishedLocales';
import { getTechnicalReviewPath } from '@/lib/technicalRouting';
import recoveryManifest from './generated-not-found-recovery.json';

type RecoveryLink = { href: string; label: string };
type TechLocale = (typeof techPublishedLocaleCodes)[number];

const recoveryGroups = [
  { sections: ['guide'], label: 'Guide', path: '/guide', locales: techPublishedLocaleCodes },
  { sections: ['faq'], label: 'FAQ', path: '/faq', locales: faqPublishedLocaleCodes },
  {
    sections: ['contact'],
    label: 'Contact',
    path: '/contact',
    locales: contactPublishedLocaleCodes
  },
  {
    sections: ['compare'],
    label: 'Compare',
    path: '/compare',
    locales: comparisonPublishedLocaleCodes
  },
  {
    sections: [
      'tech-center',
      'reference',
      'api',
      'dataset',
      'deploy',
      'integration',
      'node',
      'troubleshoot',
      'tutorial'
    ],
    label: 'Tech Center',
    path: '/tech-center',
    locales: recoveryManifest.publishedTechLocales as readonly LocaleCode[]
  }
] as const;

const groupRecoveryLinks = recoveryGroups.map((group) => ({
  sections: group.sections,
  links: group.locales.map((locale) => ({
    href: isPreviewSite
      ? group.label === 'Tech Center' || group.label === 'Guide'
        ? getTechnicalReviewPath(locale, group.path)
        : getDefaultLocalePath(locale, group.path)
      : getOwnedLocaleUrl(locale, group.path),
    label: `${localeNames[locale]} · ${group.label}`
  }))
}));

const articleLocales = new Map<string, readonly TechLocale[]>();
for (const articlePath of recoveryManifest.articles.both) {
  articleLocales.set(articlePath, techPublishedLocaleCodes);
}
for (const articlePath of recoveryManifest.articles.zh) {
  articleLocales.set(articlePath, ['zh']);
}
for (const articlePath of recoveryManifest.articles.en) {
  articleLocales.set(articlePath, ['en']);
}

function getArticleRecoveryLinks(articlePath: string): RecoveryLink[] | undefined {
  const locales = articleLocales.get(articlePath);
  if (!locales) return undefined;
  return locales.map((locale) => ({
    href: isPreviewSite
      ? getTechnicalReviewPath(locale, articlePath)
      : getOwnedLocaleUrl(locale, articlePath),
    label: localeNames[locale]
  }));
}

export default function NotFoundRecovery() {
  // The static 404 is shared by all paths; resolve recovery after hydration.
  const pathname = usePathname();
  if (!pathname) return null;
  const segments = pathname.split('/').filter(Boolean);
  if (supportedLocaleCodes.some((locale) => locale === segments[0])) segments.shift();
  const articlePath = '/' + segments.join('/');
  const links =
    getArticleRecoveryLinks(articlePath) ||
    groupRecoveryLinks.find((group) => (group.sections as readonly string[]).includes(segments[0]))
      ?.links ||
    [];

  return links.map(({ href, label }) => (
    <a
      key={href}
      href={href}
      data-not-found-recovery
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#d4d4d4] bg-white px-6 text-[15px] font-medium text-[#020617] transition-colors hover:bg-[#f7f8fa] sm:w-auto"
    >
      {label}
    </a>
  ));
}
