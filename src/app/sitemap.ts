import type { MetadataRoute } from 'next';
import { locales } from '@/i18n/locales';
import { languageUrls, PUBLIC_PAGES } from '@/lib/site';

export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.flatMap((path) => {
    const languages = languageUrls(path);
    return locales.map(({ code }) => ({ url: languages[code], alternates: { languages } }));
  });
}
