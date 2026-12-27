import { loadI18n } from '@/i18n';
import { defaultLocale } from '@/i18n/locales';
import { RootDocument } from '@/screens/document';
import { NotFoundScreen } from '@/screens/not-found';

const i18n = loadI18n(defaultLocale);
export const metadata = { title: i18n.messages.site.notFound, robots: { index: false } };
export default function GlobalNotFound() {
  return (
    <RootDocument>
      <NotFoundScreen {...i18n} />
    </RootDocument>
  );
}
