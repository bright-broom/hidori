import { defaultLocale } from '@/i18n/locales';
import { webManifest } from '@/lib/manifest';

export const dynamic = 'force-static';
export const GET = () => webManifest(defaultLocale);
