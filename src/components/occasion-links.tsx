import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import type { I18n } from '@/i18n/create';
import { occasionText } from '@/i18n/occasions';
import { occasionNames, occasionPath, type Occasion } from '@/lib/occasions';

/** 用途別のページへのリンク。current は、いま見ているページ */
export function OccasionLinks({
  locale,
  href,
  current,
}: Pick<I18n, 'locale' | 'href'> & { current?: Occasion }) {
  return (
    <ul className="flex flex-wrap gap-g2">
      {occasionNames
        .filter((name) => name !== current)
        .map((name) => (
          <li key={name}>
            <Button asChild variant="soft">
              <Link href={href(occasionPath(name))}>
                {occasionText[locale][name].name}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </li>
        ))}
    </ul>
  );
}
