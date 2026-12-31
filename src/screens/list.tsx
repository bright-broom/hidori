'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarPlus, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { BrandIcon } from '@/components/brand';
import { useRepeat } from '@/components/event/repeat';
import { Dock, Footer, Loading, Screen, Shell } from '@/components/shell';
import { BigDate } from '@/components/slots';
import { Actions, Button, PageTitle, Panel, RowButton, SectionTitle } from '@/components/ui';
import { useConfirm } from '@/components/ui/confirm';
import { useI18n } from '@/i18n/context';
import { deleteSchedule, errorCode, loadSchedule } from '@/lib/api';
import { nextDecided } from '@/lib/domain/plan';
import { joinTime, lastDate, today } from '@/lib/domain/time';
import { isApp } from '@/lib/platform';
import {
  clearDevice,
  forgetEvent,
  hasInput,
  isOver,
  saveEvent,
  savedEvent,
  savedEvents,
  type SavedEvent,
} from '@/lib/store';

/** 終わった日程を、最初に見せる件数 */
const RECENT = 5;

export function ListScreen() {
  const { messages: m, t, href, slot, day, from } = useI18n();
  const router = useRouter();
  const confirm = useConfirm();
  const repeat = useRepeat();
  const [allOver, setAllOver] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [events, setEvents] = useState<SavedEvent[] | null>(null);
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const saved = savedEvents();
    setEvents(saved);
    let active = true;
    // 前に開いてからの変化を取り込む。並びは変えない
    void Promise.all(
      saved.slice(0, 20).map(async (event) => {
        try {
          const { plan, answers } = await loadSchedule(event);
          const decided = nextDecided(plan, today());
          const { title, deadline, expected } = plan;
          const until = lastDate(plan.slots);
          const next = {
            ...event,
            title,
            deadline,
            decided,
            until,
            count: answers.length,
            expected,
          };
          // 読み込んでいる間に消した日程を、一覧に戻さない
          if (!savedEvent(event.id)) return;
          saveEvent(event.id, next);
          if (active)
            setEvents((all) => all?.map((item) => (item.id === event.id ? next : item)) ?? null);
        } catch (error) {
          if (active && errorCode(error) === 'notFound')
            setGone((ids) => new Set([...ids, event.id]));
        }
      }),
    );
    return () => {
      active = false;
    };
  }, []);
  if (!events)
    return (
      <Shell menu={false}>
        <Loading />
      </Shell>
    );
  async function reset(all: readonly SavedEvent[]) {
    const mine = all.filter(({ id, admin }) => admin && !gone.has(id));
    const joined = all.length - mine.length;
    const accepted = await confirm({
      title: m.reset.confirmTitle,
      text: m.reset.confirmText,
      action: m.reset.action,
      children: all.length > 0 && (
        <ul className="mt-g1 flex flex-col gap-g2 rounded-control bg-canvas p-g3 text-note">
          {mine.length > 0 && <li>{t(m.reset.organizing, { count: mine.length })}</li>}
          {joined > 0 && <li>{t(m.reset.answered, { count: joined })}</li>}
        </ul>
      ),
    });
    if (!accepted) return;
    setResetting(true);
    // 消せなかった日程は鍵を残す。鍵をなくすと、幹事でも消せなくなる
    const failed = new Set<string>();
    for (const event of mine) {
      try {
        await deleteSchedule(event);
        forgetEvent(event.id);
      } catch (error) {
        if (!['notFound', 'forbidden'].includes(errorCode(error))) failed.add(event.id);
      }
    }
    clearDevice(failed);
    setEvents(savedEvents());
    setResetting(false);
    window.scrollTo(0, 0);
    if (failed.size) toast.error(t(m.reset.failed, { count: failed.size }));
    else toast.success(m.reset.done);
  }
  const link = (event: SavedEvent) => window.location.assign(href(`/e/${event.id}#${event.key}`));
  const [next] = events
    .filter(({ id, decided }) => decided?.date && decided.date >= today() && !gone.has(id))
    .toSorted((a, b) =>
      `${a.decided!.date}${a.decided!.time}`.localeCompare(`${b.decided!.date}${b.decided!.time}`),
    );
  const now = today();
  const current = events.filter((event) => !isOver(event, now));
  const lastDay = ({ decided, until = '' }: SavedEvent) => decided?.date ?? until;
  const over = events
    .filter((event) => isOver(event, now))
    .toSorted((a, b) => lastDay(b).localeCompare(lastDay(a)));
  async function again(event: SavedEvent) {
    try {
      const { plan, hidden } = await loadSchedule(event);
      await repeat(plan, hidden);
    } catch (error) {
      toast.error(m.errors[errorCode(error)]);
    }
  }
  const status = (event: SavedEvent) => {
    const { decided, admin, count, expected, deadline } = event;
    if (decided) return t(m.list.decided, { slot: slot(decided) });
    if (isOver(event, now)) return m.list.overUndecided;
    if (!admin) return m.list.pending;
    return [
      !count
        ? m.list.waiting
        : expected
          ? t(m.remind.progress, { total: expected, count })
          : t(m.list.status, { count }),
      ...(deadline ? [t(m.list.until, { day: day(deadline) })] : []),
    ].join(m.common.separator);
  };
  const group = (title: string, items: SavedEvent[], more?: ReactNode) =>
    items.length > 0 && (
      <Panel className="flex flex-col gap-g1">
        <SectionTitle title={title} />
        <ul>
          {items.map((event) => (
            <li key={event.id}>
              {gone.has(event.id) ? (
                <div className="flex items-center justify-between gap-g3 py-2">
                  <span className="min-w-0 text-note text-muted">
                    <span className="block text-base wrap-anywhere">{event.title}</span>
                    {m.list.gone}
                  </span>
                  <Button
                    variant="soft"
                    size="sm"
                    onClick={() => {
                      forgetEvent(event.id);
                      setEvents(events.filter(({ id }) => id !== event.id));
                    }}
                  >
                    {m.list.forget}
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-g3">
                  <div className="min-w-0 flex-1">
                    <RowButton title={event.title} onClick={() => link(event)} />
                    <p className="-mt-3 pb-g2 text-note text-muted">{status(event)}</p>
                  </div>
                  {event.admin && isOver(event, now) && (
                    <Button
                      variant="soft"
                      size="sm"
                      aria-label={t(m.repeat.named, { title: event.title })}
                      onClick={() => void again(event)}
                    >
                      {m.list.again}
                    </Button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
        {more}
      </Panel>
    );
  return (
    <Shell menu={false}>
      <Screen
        smile={next ? 1 : events.length ? 0.5 : 0.2}
        stage={
          <>
            <PageTitle small={!!next} title={m.list.title}>
              {m.list.lead}
            </PageTitle>
            {next?.decided && (
              // 押せる範囲は、日付の全体に広げる
              <div className="relative mt-g4">
                <p className="font-bold">{m.list.next}</p>
                <BigDate slot={next.decided} size="mega" />
                <div className="mt-g2 flex items-center justify-between gap-g3">
                  <Button
                    variant="quiet"
                    onClick={() => link(next)}
                    className="h-auto min-w-0 shrink justify-start p-0 text-start text-head font-extrabold whitespace-normal text-main wrap-anywhere transition-none after:absolute after:inset-0 active:scale-none"
                  >
                    {next.title}
                  </Button>
                  <span className="shrink-0 text-note">{from(joinTime(next.decided))}</span>
                </div>
              </div>
            )}
            {!events.length && (
              <div className="mt-g4 flex items-center gap-g3">
                <BrandIcon bare mood="wait" className="size-[3.4375rem]" />
                <div className="min-w-0">
                  <h2 className="text-head font-extrabold">{m.list.empty}</h2>
                  <p className="text-note">{m.list.emptyText}</p>
                </div>
              </div>
            )}
          </>
        }
        dock={
          <Dock>
            <Button variant="dock" size="lg" onClick={() => router.push(href('/'))}>
              <CalendarPlus className="size-[1.125rem]" aria-hidden="true" />
              {m.list.create}
            </Button>
          </Dock>
        }
      >
        {group(
          m.list.organizing,
          current.filter(({ admin }) => admin),
        )}
        {group(
          m.list.answered,
          current.filter(({ admin }) => !admin),
        )}
        {group(
          m.list.over,
          allOver ? over : over.slice(0, RECENT),
          over.length > RECENT && !allOver && (
            <Actions>
              <Button variant="quiet" size="sm" onClick={() => setAllOver(true)}>
                {t(m.list.more, { count: over.length - RECENT })}
              </Button>
            </Actions>
          ),
        )}
        {(events.length > 0 || hasInput()) && (
          <Panel className="pt-g2">
            <RowButton
              icon={RotateCcw}
              title={resetting ? m.reset.working : m.reset.title}
              note={m.reset.note}
              onClick={() => !resetting && void reset(events)}
            />
          </Panel>
        )}
        <p className="text-note text-muted">{isApp() ? m.list.noteApp : m.list.note}</p>
        <div className="flex flex-wrap items-center justify-end gap-x-g4">
          <Button
            variant="quiet"
            size="sm"
            className="px-0"
            onClick={() => router.push(href('/privacy'))}
          >
            {m.site.privacy}
          </Button>
          <Footer />
        </div>
      </Screen>
    </Shell>
  );
}
