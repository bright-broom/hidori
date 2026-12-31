'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { CalendarDays, CalendarPlus, Check, Copy, Send } from 'lucide-react';
import { toast } from 'sonner';
import { BrandIcon, Smile, SmileLine } from '@/components/brand';
import { Actions, Button, Panel, Sheet, Tap } from '@/components/ui';
import { useI18n } from '@/i18n/context';
import { localizePath, locales, splitLocale } from '@/i18n/locales';
import { canShare, rememberLanguage, shareText } from '@/lib/platform';
import { cn } from '@/lib/utils';

type Step = 0 | 1 | 2;
type StepsProps = {
  /** いま見ている手順 */
  current: Step;
  /** 押して移れる手順だけを渡す */
  onSelect?: Partial<Record<number, () => void>>;
};
/** 幹事の3段階。いる場所を濃い面で示し、押すと移る */
function Steps({ current, onSelect = {} }: StepsProps) {
  const { messages: m } = useI18n();
  return (
    <ol aria-label={m.steps.label} className="flex items-center text-note font-bold">
      {[m.steps.dates, m.steps.answers, m.steps.decided].map((name, index) => {
        const active = index === current;
        const select = onSelect[index];
        const label = (
          <span
            className={cn(
              'flex h-8 items-center rounded-full px-g2 whitespace-nowrap min-[360px]:px-g3',
              active && 'bg-main text-sub',
              !active && !select && 'font-normal text-muted',
            )}
          >
            {name}
          </span>
        );
        return (
          <li key={name} aria-current={active ? 'step' : undefined}>
            {select ? (
              <Tap onClick={select} className="flex min-h-11 min-w-11 items-center justify-center">
                {label}
              </Tap>
            ) : (
              <div className="flex min-h-11 items-center">{label}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * どの画面も、上が柚子色の面、下が白い紙。広い画面では左右に並べる。
 * wide は、紹介のように1枚で読むページ。
 */
export function Shell({
  children,
  menu = true,
  steps,
  wide = false,
}: {
  children: ReactNode;
  menu?: boolean;
  steps?: StepsProps;
  wide?: boolean;
}) {
  const { messages: m, href } = useI18n();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-main p-4 text-sub focus:not-sr-only focus:fixed focus:top-4"
      >
        {m.common.skip}
      </a>
      {/* 動かしたときに、時計や電池の表示へ画面の文字が重ならないようにする */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[env(safe-area-inset-top)] bg-accent"
      />
      <header
        className={cn(
          'bg-accent pt-[env(safe-area-inset-top)]',
          !wide && 'lg:fixed lg:top-0 lg:left-0 lg:z-20 lg:w-stage',
        )}
      >
        <div
          className={cn(
            'flex min-h-14 items-center justify-between gap-g1 px-[max(1rem,env(safe-area-inset-left))] lg:min-h-20 lg:px-g5',
            wide && 'mx-auto max-w-[76rem]',
          )}
        >
          <Link
            href={href('/')}
            aria-label="hidori"
            className="flex min-h-11 min-w-11 items-center gap-g1 rounded-control"
          >
            <BrandIcon bare className="size-[1.875rem]" />
            {!steps && <span className="text-head font-extrabold tracking-tight">hidori</span>}
          </Link>
          {steps && <Steps {...steps} />}
          {menu && (
            <Button
              asChild
              variant="quiet"
              size={steps ? 'icon' : 'sm'}
              className={cn('-me-g2 text-main', !steps && 'px-g2')}
            >
              <Link href={href('/list')} aria-label={m.list.title}>
                <CalendarDays className="size-5" aria-hidden="true" />
                {!steps && m.list.title}
              </Link>
            </Button>
          )}
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
    </div>
  );
}
/** 柚子色の面（stage）と白い紙（children）。主な操作は dock に置き、いつも親指の届く所に出す */
export function Screen({
  stage,
  smile = 0.5,
  dock,
  children,
}: {
  stage: ReactNode;
  smile?: number;
  dock?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col lg:ps-stage">
      <div className="bg-accent lg:fixed lg:inset-y-0 lg:left-0 lg:z-10 lg:flex lg:w-stage lg:flex-col lg:overflow-y-auto lg:pt-20 lg:pb-36">
        <div className="mx-auto w-full max-w-[42rem] px-[max(1rem,env(safe-area-inset-left))] pt-g1 pb-g1 lg:px-g5 lg:pt-g5">
          {stage}
        </div>
        <div className="mt-auto lg:px-12 lg:pt-g4">
          <SmileLine smile={smile} />
        </div>
      </div>
      <Smile smile={smile} />
      <div
        className={cn(
          'mx-auto flex w-full max-w-[42rem] flex-1 flex-col gap-g4 px-[max(1rem,env(safe-area-inset-left))] pt-g1 lg:px-g5 lg:pt-g5',
          dock
            ? 'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-g5'
            : 'pb-[max(2.125rem,env(safe-area-inset-bottom))]',
        )}
      >
        {children}
      </div>
      {dock}
    </div>
  );
}
/** 紹介のページの、いちばん上の面 */
export function Hero({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <>
      <section className="bg-accent pt-g4 pb-g3 lg:pt-16 lg:pb-g5">
        <div className={cn('mx-auto max-w-[76rem] px-4 lg:px-g5', className)}>{children}</div>
      </section>
      <Smile smile={1} wide />
    </>
  );
}
/** 画面の下に、いつも出しておく帯。左に今の状態、右に次にすることを置く */
export function Dock({ info, children }: { info?: ReactNode; children: ReactNode }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 p-g2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:right-auto lg:w-stage lg:p-g4">
      <div className="pointer-events-auto mx-auto flex min-h-[4.5rem] max-w-[34rem] items-center justify-between gap-g3 rounded-panel bg-main p-g2 text-sub">
        {info ? (
          <div
            aria-live="polite"
            className="min-w-0 flex-1 ps-g3 text-note leading-snug font-bold wrap-anywhere"
          >
            {info}
          </div>
        ) : null}
        {/* 伝えることがなければ、ボタンを幅いっぱいにする */}
        <div
          className={cn(
            'flex items-center gap-g1',
            info ? 'shrink-0' : 'flex-1 *:last:flex-1 lg:*:only:bg-main lg:*:only:text-sub',
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export function Loading() {
  const { messages } = useI18n();
  return (
    <div
      role="status"
      className="z-30 flex flex-1 flex-col items-center justify-center gap-g4 bg-accent pb-24"
    >
      <BrandIcon bare mood="wait" className="size-[5.5625rem]" />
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
    <Panel className="flex flex-col gap-g2">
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
