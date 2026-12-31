import Link from 'next/link';
import { BrandIcon } from '@/components/brand';
import { Dock, Screen, Shell } from '@/components/shell';
import { Button, PageTitle } from '@/components/ui';
import type { I18n } from '@/i18n/create';

export function NotFoundScreen({ messages: { site }, href }: I18n) {
  return (
    <Shell>
      <Screen
        smile={0}
        stage={
          <>
            <BrandIcon bare mood="sad" className="mb-g3 size-[5.5625rem]" />
            <PageTitle title={site.notFound}>{site.notFoundReason}</PageTitle>
          </>
        }
        dock={
          <Dock>
            <Button asChild variant="dock" size="lg">
              <Link href={href('/')}>{site.home}</Link>
            </Button>
          </Dock>
        }
      />
    </Shell>
  );
}
