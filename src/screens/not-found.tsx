import Link from 'next/link';
import { BrandIcon } from '@/components/brand';
import { Column, Shell } from '@/components/shell';
import { Actions, Button, PageTitle } from '@/components/ui';
import type { I18n } from '@/i18n/create';

export function NotFoundScreen({ messages: { site }, href }: I18n) {
  return (
    <Shell>
      <Column>
        <BrandIcon mood="sad" className="size-[5.5625rem]" />
        <PageTitle title={site.notFound}>{site.notFoundReason}</PageTitle>
        <Actions>
          <Button asChild size="lg">
            <Link href={href('/')}>{site.home}</Link>
          </Button>
        </Actions>
      </Column>
    </Shell>
  );
}
