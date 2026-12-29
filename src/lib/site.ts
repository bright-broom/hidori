import { occasionNames, occasionPath } from './occasions';
import { defaultLocale, localizePath, locales } from '@/i18n/locales';

/** 公開先。ドメインを変えたらここも変える */
export const SITE = new URL('https://hidori.brightbroom.dpdns.org');
/** 問い合わせ先 */
export const CONTACT = 'toshikiii7@gmail.com';
/** Microsoft Store の配布ページ。cid は、どこから来たかをストアの集計で見分ける印 */
export const MICROSOFT_STORE = 'https://apps.microsoft.com/detail/9P0ZNRJ51C8N?cid=about';
/** 検索に出してよいページ。日程のページと一覧は、公開後も出さない */
export const PUBLIC_PAGES = ['/', '/about', '/privacy', ...occasionNames.map(occasionPath)];
/** 同じページの、各言語の URL。どの言語にも当てはまらない人には日本語を見せる */
export const languageUrls = (path: string): Record<string, string> =>
  Object.fromEntries([
    ...locales.map(({ code }) => [code, new URL(localizePath(path, code), SITE).href]),
    ['x-default', new URL(localizePath(path, defaultLocale), SITE).href],
  ]);
