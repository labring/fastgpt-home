import DeferredSiteIntegrations from '@/app/DeferredSiteIntegrations';
import MotionProvider from '@/components/home/motion/MotionProvider';
import ConsultationDialog from '@/components/consultation/ConsultationDialog';
import { siteConfig } from '@/config/site';
import { cn } from '@/lib/utils';
import { defaultLocale } from '@/lib/i18n';
import { htmlLangScript } from '@/lib/htmlLang';
import { contactLinkAttributionScript } from '@/lib/contactLinkAttribution';
import { topBannerBootstrapScript } from '@/lib/topBannerDismissal';
import { localeDirections, localeHtmlLangs } from '@/lib/locales';
import { currentSiteVariant } from '@/lib/siteRouting';
import '@/styles/globals.css';
import 'katex/dist/katex.min.css';
import { Viewport } from 'next';
import { Inter as FontSans } from 'next/font/google';
import { IBM_Plex_Sans as FontDisplay } from 'next/font/google';

const fontSans = FontSans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
  preload: true
});

const fontDisplay = FontDisplay({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-display',
  display: 'swap'
});

const siteMetadataOther: Record<string, string> = {};
if (currentSiteVariant === 'cn') {
  siteMetadataOther['applicable-device'] = 'pc,mobile';
}
const baiduSiteVerification = process.env.NEXT_PUBLIC_BAIDU_KEY?.trim();
if (baiduSiteVerification) {
  siteMetadataOther['baidu-site-verification'] = baiduSiteVerification;
}
const googleSiteVerification = process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION_ID?.trim();
if (googleSiteVerification) {
  siteMetadataOther['google-site-verification'] = googleSiteVerification;
}
const bingSiteVerification = process.env.NEXT_PUBLIC_BING_VERIFICATION?.trim();
if (bingSiteVerification) {
  siteMetadataOther['msvalidate.01'] = bingSiteVerification;
}

export const metadata = {
  title: siteConfig.name,
  description: siteConfig.description,
  keywords: siteConfig.keywords,
  authors: siteConfig.authors,
  creator: siteConfig.creator,
  icons: siteConfig.icons,
  metadataBase: new URL(siteConfig.metadataBase as string),
  robots: {
    index: true,
    follow: true
  },
  openGraph: siteConfig.openGraph,
  twitter: siteConfig.twitter,
  ...(Object.keys(siteMetadataOther).length > 0 ? { other: siteMetadataOther } : {})
};
export const viewport: Viewport = {
  themeColor: siteConfig.themeColors
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang={localeHtmlLangs[defaultLocale] || defaultLocale}
      dir={localeDirections[defaultLocale] || 'ltr'}
      className="dark"
      style={{ colorScheme: 'dark' }}
      suppressHydrationWarning
    >
      <head>
        {/* Synchronously set html[lang] from URL path — must run before hydration */}
        <script dangerouslySetInnerHTML={{ __html: htmlLangScript }} />
        {/* Hide a previously dismissed top banner before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: topBannerBootstrapScript }} />
        {/* Preserve approved attribution query keys before interactive hydration. */}
        <script dangerouslySetInnerHTML={{ __html: contactLinkAttributionScript }} />
      </head>
      <body
        className={cn(
          'min-h-screen font-sans antialiased',
          fontSans.variable,
          fontDisplay.variable
        )}
      >
        <MotionProvider>{children}</MotionProvider>
        <ConsultationDialog />
        <DeferredSiteIntegrations />
      </body>
    </html>
  );
}
