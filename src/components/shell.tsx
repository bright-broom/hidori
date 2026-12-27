'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { CalendarCheck, CalendarDays, Check, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Actions, Button, Sheet } from '@/components/ui';
import { useI18n } from '@/i18n/context';
import { localizePath, locales, splitLocale } from '@/i18n/locales';
import { cn } from '@/lib/utils';

export function Shell({ children, menu = true }: { children: ReactNode; menu?: boolean }) {
  const { messages: m, href } = useI18n();
  return (
    <div className="mx-auto flex min-h-dvh max-w-[84rem] flex-col px-[max(1rem,env(safe-area-inset-left))] pb-[max(2.125rem,env(safe-area-inset-bottom))] sm:px-g5 lg:px-12">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-main p-4 text-sub focus:not-sr-only focus:fixed focus:top-4"
      >
        {m.common.skip}
      </a>
      <header className="flex min-h-16 items-center justify-between gap-g3 pt-[env(safe-area-inset-top)] lg:min-h-20">
        <Link href={href('/')} className="flex min-h-11 items-center gap-g2 rounded-control">
          <span className="flex size-[2.125rem] items-center justify-center rounded-control bg-main text-accent">
            <CalendarCheck className="size-5" strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span className="text-head font-extrabold tracking-tight">hidori</span>
        </Link>
        {menu && (
          <Button asChild variant="quiet" size="sm" className="px-g2">
            <Link href={href('/list')}>
              <CalendarDays className="size-[1.125rem]" aria-hidden="true" />
              {m.list.title}
            </Link>
          </Button>
        )}
      </header>
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
    </div>
  );
}

type Overview = { title: string; label: string; value: string; unit?: string; note?: string };
/** 幹事の3段階。スマホは上の進み具合、PC は左の濃い面で示す */
export function Steps({
  current,
  overview,
  children,
}: {
  current: 0 | 1 | 2;
  overview: Overview;
  children: ReactNode;
}) {
  const { messages: m } = useI18n();
  const steps = [m.steps.dates, m.steps.answers, m.steps.decided];
  return (
    <div className="grid items-start gap-g3 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-x-g5">
      <ol aria-label={m.steps.label} className="grid grid-cols-3 gap-g1 pt-g2 text-note lg:hidden">
        {steps.map((step, index) => (
          <li key={step} aria-current={index === current ? 'step' : undefined}>
            <span
              className={cn(
                'mb-g1 block h-[5px] rounded-full',
                index < current ? 'bg-main' : index === current ? 'bg-accent' : 'bg-track',
              )}
            />
            <span
              className={cn(
                'flex items-center gap-1',
                index === current ? 'font-bold' : 'text-muted',
              )}
            >
              {index < current && <Check className="size-3" aria-hidden="true" />}
              {step}
            </span>
          </li>
        ))}
      </ol>
      <aside className="hidden rounded-panel bg-main p-3 text-sub lg:block">
        <div className="p-3 pb-g4">
          <p className="text-head font-bold wrap-anywhere">{overview.title}</p>
          <p className="mt-g3 text-note">{overview.label}</p>
          <p className="text-hero font-extrabold tracking-tight text-accent">
            {overview.value}
            <span className="ms-1 text-head tracking-normal">{overview.unit}</span>
          </p>
          {overview.note && <p className="mt-g2 text-note">{overview.note}</p>}
        </div>
        <ol aria-label={m.steps.label}>
          {steps.map((step, index) => (
            <li
              key={step}
              aria-current={index === current ? 'step' : undefined}
              className={cn(
                'flex min-h-[3.25rem] items-center gap-g3 rounded-control px-3 font-bold',
                index === current && 'bg-accent text-main',
              )}
            >
              <span
                className={cn(
                  'flex size-[1.625rem] shrink-0 items-center justify-center rounded-full text-note',
                  index < current && 'bg-sub text-main',
                  index === current && 'bg-main text-accent',
                  index > current && 'border border-line',
                )}
              >
                {index < current ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </aside>
      <div className="flex min-w-0 flex-col gap-4 lg:gap-g4">{children}</div>
    </div>
  );
}
/** 手順のない画面。読みやすい幅に収める */
export function Column({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full min-w-0 flex-col gap-4 pt-g2 lg:gap-g4',
        wide ? 'max-w-[66.5rem]' : 'max-w-[34rem]',
      )}
    >
      {children}
    </div>
  );
}
/** PC では、主な内容と補足を 1.618:1 で左右に並べる */
export function Split({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div className="grid items-start gap-4 lg:gap-g4 xl:grid-cols-[minmax(0,1.618fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4 lg:gap-g4">{main}</div>
      <div className="flex min-w-0 flex-col gap-4 lg:gap-g4">{side}</div>
    </div>
  );
}

export function Loading() {
  const { messages } = useI18n();
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-g4 pb-24">
      <LoaderCircle className="size-[3.4375rem] animate-spin" aria-hidden="true" />
      <span className="font-bold">{messages.common.loading}</span>
    </div>
  );
}

export function LanguageButton() {
  const { messages: m, locale } = useI18n();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <Actions>
      <Button variant="quiet" size="sm" className="px-0" onClick={() => setOpen(true)}>
        {m.common.languageNow}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={m.common.language}>
        <div className="flex flex-col gap-g1">
          {locales.map(({ code, name }) => (
            <Button
              key={code}
              variant={code === locale ? 'soft' : 'quiet'}
              className={cn('justify-between text-main', code === locale && 'bg-accent')}
              aria-current={code === locale || undefined}
              lang={code}
              onClick={() => {
                // html の lang ごと替えるため、読み込み直す。# より後ろの鍵は残す
                const url = new URL(window.location.href);
                url.pathname = localizePath(splitLocale(path).path, code);
                window.location.assign(url);
              }}
            >
              {name}
              {code === locale && <Check className="size-5" aria-hidden="true" />}
            </Button>
          ))}
        </div>
        <p className="text-note text-muted">{m.common.languageNote}</p>
      </Sheet>
    </Actions>
  );
}

export function useCopy() {
  const { messages } = useI18n();
  return async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(messages.common.copied);
    } catch {
      toast.error(messages.common.copyFailed);
    }
  };
}
