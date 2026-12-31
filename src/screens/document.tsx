import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ConfirmProvider } from '@/components/ui/confirm';
import { Startup } from '@/components/startup';
import { Toaster } from '@/components/ui/sonner';
import { palette, themeVariables } from '@/design/theme';
import { loadI18n, loadMessages } from '@/i18n';
import { I18nProvider } from '@/i18n/context';
import { defaultLocale, isLocale, localizePath, locales, type Locale } from '@/i18n/locales';
import { aboutText } from '@/i18n/about';
import { AboutScreen } from './about';
import { APP_STORE_ID, languageUrls, PUBLIC_PAGES, SITE } from '@/lib/site';
import { CreateScreen } from './create';
import { EventScreen } from './event';
import { isOccasion, occasionNames, occasionPath, type Occasion } from '@/lib/occasions';
import { occasionText } from '@/i18n/occasions';
import { OccasionScreen } from './occasion';
import { ListScreen } from './list';
import { PrivacyScreen } from './privacy';
import '@/app/globals.css';

// 英数字だけに使う欧文書体。日本語は端末の書体のまま表示する
const numerals = localFont({
  src: '../design/fonts/red-hat-display-latin.woff2',
  weight: '300 900',
  variable: '--font-numerals',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0020-007E' }],
});
const letters = localFont({
  src: '../design/fonts/red-hat-display-latin-ext.woff2',
  weight: '300 900',
  variable: '--font-letters',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0100-024F' }],
});
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: palette.accent,
  colorScheme: 'light',
};
export function RootDocument({
  locale = defaultLocale,
  children,
}: {
  locale?: Locale;
  children: ReactNode;
}) {
  return (
    <html
      lang={locale}
      className={`${numerals.variable} ${letters.variable}`}
      style={themeVariables}
    >
      <body>
        <I18nProvider locale={locale} messages={loadMessages(locale)}>
          <ConfirmProvider>{children}</ConfirmProvider>
          <Toaster />
          <Startup />
        </I18nProvider>
      </body>
    </html>
  );
}

type Props = { params: Promise<{ locale?: string }> };
const localeOf = async ({ params }: Props): Promise<Locale> => {
  const { locale = defaultLocale } = await params;
  return isLocale(locale) ? locale : defaultLocale;
};
type I18n = ReturnType<typeof loadI18n>;
/** 1つの画面を、日本語の URL（/list）とほかの言語の URL（/en/list）の両方で出す */
function definePage(
  path: string,
  render: (i18n: I18n) => ReactNode,
  text: (i18n: I18n) => { title: string; description?: string },
) {
  const index = PUBLIC_PAGES.includes(path);
  const urls = languageUrls(path);
  return {
    Page: async (props: Props) => render(loadI18n(await localeOf(props))),
    async generateMetadata(props: Props): Promise<Metadata> {
      const locale = await localeOf(props);
      const { title, description } = text(loadI18n(locale));
      return {
        title,
        description,
        applicationName: 'hidori',
        metadataBase: SITE,
        // Google Search Console の持ち主の確認。消すと登録が外れる
        verification: { google: '-BsVAj1c7s_CzPVSeFlYq6ZfjOw51-QXrcsmKOFCt1w' },
        manifest: localizePath('/manifest.webmanifest', locale),
        icons: { icon: '/icon.svg', apple: '/apple-touch-icon.png' },
        openGraph: {
          title,
          description,
          siteName: 'hidori',
          type: 'website',
          // LINE などに貼ったときに出る画像。中身は暗号化されているので、どの日程も同じ絵にする
          images: [{ url: `/og-${locale}.png`, width: 1200, height: 630 }],
        },
        twitter: { card: 'summary_large_image' },
        ...(index
          ? {
              alternates: { canonical: urls[locale], languages: urls },
              // iPhone の Safari で、上にアプリの案内を出す。回答する人の画面には出さない
              ...(APP_STORE_ID && process.env.APP_BUILD !== '1'
                ? { itunes: { appId: APP_STORE_ID } }
                : {}),
            }
          : { robots: { index: false } }),
      };
    },
  };
}
export const createPage = definePage(
  '/',
  () => <CreateScreen />,
  ({ messages: { site } }) => ({ title: site.title, description: site.description }),
);
// リンクの中身は暗号化されているので、イベント名は出せない
export const eventPage = definePage(
  '/e',
  () => <EventScreen />,
  ({ messages: { site } }) => ({ title: site.eventTitle, description: site.eventDescription }),
);
export const listPage = definePage(
  '/list',
  () => <ListScreen />,
  ({ messages: { list } }) => ({ title: `${list.title} | hidori` }),
);
export const privacyPage = definePage(
  '/privacy',
  (i18n) => <PrivacyScreen {...i18n} />,
  ({ messages: { site } }) => ({ title: `${site.privacy} | hidori` }),
);
export const aboutPage = definePage(
  '/about',
  (i18n) => <AboutScreen {...i18n} />,
  ({ locale }) => aboutText[locale],
);
const occasionPages = Object.fromEntries(
  occasionNames.map((occasion) => [
    occasion,
    definePage(
      occasionPath(occasion),
      (i18n) => <OccasionScreen {...i18n} occasion={occasion} />,
      ({ locale }) => occasionText[locale][occasion],
    ),
  ]),
) as Record<Occasion, ReturnType<typeof definePage>>;
type OccasionProps = { params: Promise<{ locale?: string; occasion: string }> };
const pageOf = async ({ params }: OccasionProps) => {
  const { occasion } = await params;
  if (!isOccasion(occasion)) notFound();
  return occasionPages[occasion];
};
/** 用途別の紹介ページをまとめて出す */
export const occasionPage = {
  generateStaticParams: () => occasionNames.map((occasion) => ({ occasion })),
  Page: async (props: OccasionProps) => (await pageOf(props)).Page(props),
  generateMetadata: async (props: OccasionProps) => (await pageOf(props)).generateMetadata(props),
};
export const localeParams = () =>
  locales.filter(({ code }) => code !== defaultLocale).map(({ code }) => ({ locale: code }));
