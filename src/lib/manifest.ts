import { palette } from '@/design/theme';
import { loadMessages } from '@/i18n';
import { aboutText } from '@/i18n/about';
import { localizePath, type Locale } from '@/i18n/locales';

/** Web をアプリとして入れるときの設定。Microsoft Store のパッケージもこれを元に作る */
export function webManifest(locale: Locale): Response {
  const { site, list } = loadMessages(locale);
  const icon = (size: number, purpose: 'any' | 'maskable') => ({
    src: `/icons/${purpose}-${size}.png`,
    sizes: `${size}x${size}`,
    type: 'image/png',
    purpose,
  });
  return Response.json({
    id: '/',
    name: 'hidori',
    short_name: 'hidori',
    description: aboutText[locale].description,
    lang: locale,
    dir: 'ltr',
    start_url: localizePath('/', locale),
    scope: '/',
    display: 'standalone',
    // 開いたままの画面があれば、リンクをそこで開く
    launch_handler: { client_mode: 'navigate-existing' },
    background_color: palette.canvas,
    theme_color: palette.canvas,
    categories: ['productivity', 'utilities', 'social'],
    icons: [icon(192, 'any'), icon(512, 'any'), icon(192, 'maskable'), icon(512, 'maskable')],
    shortcuts: [
      { name: site.home, url: localizePath('/', locale), icons: [icon(192, 'any')] },
      { name: list.title, url: localizePath('/list', locale), icons: [icon(192, 'any')] },
    ],
  });
}
