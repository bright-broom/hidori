import type { Locale } from '@/i18n/locales';
import { webManifest } from '@/lib/manifest';
import { localeParams } from '@/screens/document';

export const dynamic = 'force-static';
export const generateStaticParams = localeParams;
export async function GET(_: Request, { params }: { params: Promise<{ locale: string }> }) {
  return webManifest((await params).locale as Locale);
}
