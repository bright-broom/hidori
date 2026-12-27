/** 対応する言語。code は URL と html の lang に使う。訳がそろった言語だけをここに加える */
export const locales = [
  { code: 'ja', name: '日本語' },
  { code: 'en', name: 'English' },
] as const;
export type Locale = (typeof locales)[number]['code'];

/** 先頭に言語を付けない URL で表示する言語。ほかの言語は /en/ のように先頭に付ける */
export const defaultLocale: Locale = 'ja';
export const isLocale = (value: string): value is Locale =>
  locales.some(({ code }) => code === value);

/** URL の先頭の言語を外したパスと、その言語 */
export function splitLocale(path: string): { locale: Locale; path: string } {
  const [, first = '', ...rest] = path.split('/');
  return first !== defaultLocale && isLocale(first)
    ? { locale: first, path: `/${rest.join('/')}` }
    : { locale: defaultLocale, path };
}
export function localizePath(path: string, locale: Locale): string {
  if (locale === defaultLocale) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}
