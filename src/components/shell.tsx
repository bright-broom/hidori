'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { CalendarDays, CalendarPlus, Check, Copy, Send } from 'lucide-react';
import { toast } from 'sonner';
import { BrandIcon } from '@/components/brand';
import { Actions, Button, Panel, Sheet, Tap } from '@/components/ui';
import { useI18n } from '@/i18n/context';
import { localizePath, locales, splitLocale } from '@/i18n/locales';
import { canShare, rememberLanguage, shareText } from '@/lib/platform';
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
      {/* 動かしたときに、時計や電池の表示へ画面の文字が重ならないようにする */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[env(safe-area-inset-top)] bg-canvas"
      />
      <header className="flex min-h-16 items-center justify-between gap-g3 pt-[env(safe-area-inset-top)] lg:min-h-20">
        <Link href={href('/')} className="flex min-h-11 items-center gap-g2 rounded-control">
          <BrandIcon />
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
  reached = current,
  onSelect = {},
  overview,
  children,
}: {
  /** いま見ている手順 */
  current: 0 | 1 | 2;
  /** 進んだところ。決まったあとに回答を見返すと、current より先になる */
  reached?: 0 | 1 | 2;
  /** 押して移れる手順だけを渡す */
  onSelect?: Partial<Record<number, () => void>>;
  overview: Overview;
  children: ReactNode;
}) {
  const { messages: m } = useI18n();
  const steps = [m.steps.dates, m.steps.answers, m.steps.decided].map((name, index) => ({
    name,
    select: onSelect[index],
    active: index === current,
    done: index !== current && (index < reached || reached === 2),
  }));
  return (
    <div className="grid items-start gap-g3 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-x-g5">
      <ol aria-label={m.steps.label} className="grid grid-cols-3 gap-g1 text-note lg:hidden">
        {steps.map(({ name, select, active, done }) => {
          const label = (
            <>
              <span
                className={cn(
                  'mb-g1 block h-g2 rounded-full',
                  active ? 'bg-accent' : done ? 'bg-main' : 'bg-track',
                )}
              />
              <span
                className={cn(
                  'flex items-center gap-1',
                  active ? 'font-bold' : select ? 'text-main' : 'text-muted',
                )}
              >
                {done && <Check className="size-3" aria-hidden="true" />}
                {name}
              </span>
            </>
          );
          return (
            <li key={name} aria-current={active ? 'step' : undefined}>
              {select ? (
                <Tap onClick={select} className="block min-h-11 w-full pt-g2 pb-1 text-start">
                  {label}
                </Tap>
              ) : (
                <div className="min-h-11 pt-g2 pb-1">{label}</div>
              )}
            </li>
          );
        })}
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
          {steps.map(({ name, select, active, done }, index) => {
            const row = cn(
              'flex min-h-[3.25rem] w-full items-center gap-g3 rounded-control px-3 text-start font-bold',
              active && 'bg-accent text-main',
              select && !active && 'hover:bg-sub/10',
            );
            const label = (
              <>
                <span
                  className={cn(
                    'flex size-[1.625rem] shrink-0 items-center justify-center rounded-full text-note',
                    active
                      ? 'bg-main text-accent'
                      : done
                        ? 'bg-sub text-main'
                        : 'border border-line',
                  )}
                >
                  {done ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
                </span>
                {name}
              </>
            );
            return (
              <li key={name} aria-current={active ? 'step' : undefined}>
                {select ? (
                  <Tap onClick={select} className={row}>
                    {label}
                  </Tap>
                ) : (
                  <div className={row}>{label}</div>
                )}
              </li>
            );
          })}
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
      <BrandIcon mood="wait" className="size-[5.5625rem]" />
      <span className="font-bold">{messages.common.loading}</span>
    </div>
  );
}

function LanguageButton() {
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
                rememberLanguage(code);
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
/** 答え終わった参加者に、自分でも作れることを伝える。答える前の画面には出さない */
export function Invite() {
  const { messages: m, href } = useI18n();
  return (
    <Panel className="mt-g3 flex flex-col gap-g2">
      <h2 className="text-head font-extrabold">{m.invite.title}</h2>
      <p className="text-note text-muted">{m.invite.text}</p>
      <Actions>
        <Button asChild variant="soft">
          <Link href={href('/')}>
            <CalendarPlus className="size-[1.125rem]" aria-hidden="true" />
            {m.invite.action}
          </Link>
        </Button>
      </Actions>
    </Panel>
  );
}
/** 画面の下に置く案内。はじめて来た参加者が、何のアプリかを確かめられるようにする */
export function Footer({ about = true }: { about?: boolean }) {
  const { messages: m, href } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-end gap-x-g4">
      {about && (
        <Button asChild variant="quiet" size="sm" className="px-0">
          <Link href={href('/about')}>{m.site.about}</Link>
        </Button>
      )}
      <LanguageButton />
    </div>
  );
}

/** スマホでは共有の画面を開いて、LINE などへ直接送る。使えなければコピーする */
export function useSend() {
  const copy = useCopy();
  /** 送ったら true。共有の画面を、送らずに閉じたときは false */
  return async (text: string): Promise<boolean> => {
    const result = canShare() ? await shareText(text) : 'failed';
    if (result === 'failed') await copy(text);
    return result === 'done';
  };
}
/** 押したときに起きることに合わせて、「送る」か「…をコピー」を出す */
export function SendLabel({ copy }: { copy: string }) {
  const { messages: m } = useI18n();
  const share = canShare();
  const Icon = share ? Send : Copy;
  return (
    <>
      <Icon className="size-[1.125rem]" aria-hidden="true" />
      {share ? m.send.share : copy}
    </>
  );
}
