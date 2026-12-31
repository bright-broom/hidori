'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarPlus } from 'lucide-react';
import { toast } from 'sonner';
import { BrandIcon } from '@/components/brand';
import { AnswerView, ClosedView, SentView } from '@/components/event/answer';
import { DecidedView } from '@/components/event/decided';
import { EditDetails, EditSlots, SettingsView } from '@/components/event/manage';
import { updateNotice } from '@/components/event/notice';
import { PeopleView } from '@/components/event/people';
import { EmptyResult, ResultView } from '@/components/event/result';
import type { EventProps, View } from '@/components/event/types';
import { Dock, Loading, Screen, Shell } from '@/components/shell';
import { Actions, Button, PageTitle, Panel } from '@/components/ui';
import { useI18n } from '@/i18n/context';
import {
  deleteAnswer,
  deleteSchedule,
  errorCode,
  loadSchedule,
  saveAnswer,
  saveMust,
  savePlan,
  type Schedule,
} from '@/lib/api';
import { newId, newSecret } from '@/lib/crypto';
import { nextDecided, unanswered } from '@/lib/domain/plan';
import { lastDate, today } from '@/lib/domain/time';
import type { AnswerInput, Plan } from '@/lib/domain/types';
import { publicOrigin, tick } from '@/lib/platform';
import { forgetEvent, saveEvent, savedEvent, type SavedEvent } from '@/lib/store';

const REFRESH = 30_000;
type Place = { view: View | ''; answer: string };
/** 画面は ?v= で切り替える。ブラウザの「戻る」で前の画面に戻れる */
const readPlace = (): Place => {
  const query = new URLSearchParams(window.location.search);
  return { view: (query.get('v') ?? '') as Place['view'], answer: query.get('a') ?? '' };
};
type Failure = 'cut' | 'gone' | 'offline';

export function EventScreen() {
  const i18n = useI18n();
  const { messages: m, href } = i18n;
  const router = useRouter();
  const [access, setAccess] = useState<SavedEvent | null>(null);
  const [data, setData] = useState<Schedule | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [place, setPlace] = useState<Place>({ view: '', answer: '' });
  const latest = useRef(0);

  const refresh = useCallback(async (event: SavedEvent) => {
    latest.current += 1;
    const turn = latest.current;
    const next = await loadSchedule(event);
    // 遅れて届いた古い内容で、新しい内容を上書きしない
    if (turn !== latest.current) return;
    setData(next);
    const { title, deadline, slots, expected } = next.plan;
    setAccess(
      saveEvent(event.id, {
        key: event.key,
        title,
        deadline,
        decided: nextDecided(next.plan, today()),
        until: lastDate(slots),
        count: next.answers.length,
        expected,
        // 幹事の鍵が違っていたら、参加者として開く
        admin: next.keys.admin,
        answer: savedEvent(event.id)?.answer ?? next.keys.own,
      }),
    );
  }, []);
  const start = useCallback(async () => {
    setFailure(null);
    const id = window.location.pathname.match(/\/e\/([\w-]+)\/?$/)?.[1] ?? '';
    const [key = '', admin] = window.location.hash.slice(1).split('.');
    const saved = savedEvent(id);
    const secret = /^[\w-]{22}$/.test(key) ? key : (saved?.key ?? '');
    if (!id || !secret) {
      setFailure('cut');
      return;
    }
    const event = saveEvent(id, { key: secret, ...(admin ? { admin } : {}) });
    // 幹事の鍵は端末に移し、アドレス欄に残さない。うっかり参加者へ送るのを防ぐ
    if (key !== secret || admin)
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}#${secret}`,
      );
    setPlace(readPlace());
    try {
      await refresh(event);
    } catch (error) {
      const code = errorCode(error);
      // 開けなかった日程を一覧に残さない
      if (!saved) forgetEvent(id);
      setFailure(code === 'notFound' ? 'gone' : code === 'offline' ? 'offline' : 'cut');
    }
  }, [refresh]);
  useEffect(() => {
    void start();
    const back = () => setPlace(readPlace());
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [start]);
  useEffect(() => {
    if (!access) return;
    const update = () => {
      if (!document.hidden) refresh(access).catch(() => undefined);
    };
    const timer = window.setInterval(update, REFRESH);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [access, refresh]);

  useEffect(() => {
    if (access && data) updateNotice(i18n, access, data.closed);
  }, [i18n, access, data]);

  if (failure) return <Broken failure={failure} onRetry={() => void start()} />;
  if (!access || !data)
    return (
      <Shell>
        <Loading />
      </Shell>
    );
  const { plan, answers, admin, closed, hidden } = data;
  const mine = answers.find(({ id }) => id === access.answer?.id);

  function show(view: View, answer = '') {
    const query = new URLSearchParams({ v: view, ...(answer ? { a: answer } : {}) });
    window.history.pushState(
      null,
      '',
      `${window.location.pathname}?${query}${window.location.hash}`,
    );
    setPlace({ view, answer });
    window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }
  async function run(work: () => Promise<unknown>): Promise<boolean> {
    try {
      await work();
      await refresh(access!);
      return true;
    } catch (error) {
      const code = errorCode(error);
      if (code === 'conflict') await refresh(access!).catch(() => undefined);
      toast.error(m.errors[code]);
      return false;
    }
  }
  const props: EventProps = {
    id: access.id,
    data,
    mine: mine?.id ?? '',
    show,
    run,
    change: (next: Plan, only?: boolean) => run(() => savePlan(access, next, data.rev, only)),
  };
  const people = {
    onStar: (id: string) => {
      const must = new Set(data.must);
      if (!must.delete(id)) must.add(id);
      setData({ ...data, must });
      void run(() => saveMust(access, must));
    },
    onRemove: (id: string) => run(() => deleteAnswer(access, id)),
  };
  async function send(input: AnswerInput, target: string) {
    const other = target && target !== access!.answer?.id;
    // 番号と鍵を先に残す。返事が届かずに送り直しても、同じ回答として扱われる
    const own = access!.answer ?? { id: newId(), token: newSecret() };
    if (other) await saveAnswer(access!, target, access!.admin ?? '', input);
    else {
      const event = saveEvent(access!.id, { key: access!.key, answer: own });
      setAccess(event);
      await saveAnswer(event, own.id, own.token, input);
    }
    void tick();
    await refresh(savedEvent(access!.id) ?? access!).catch(() => undefined);
    show(admin ? (other ? 'people' : 'result') : 'sent');
  }

  const manager: readonly View[] = ['people', 'settings', 'slots', 'details'];
  function current(): View {
    const { view } = place;
    if (admin && manager.includes(view as View)) return view as View;
    // 回答を幹事だけに見せる日程では、参加者は自分の回答だけを見る
    if (hidden && !admin) {
      if (plan.decided) return 'decided';
      if (closed) return 'closed';
      return view !== 'answer' && mine && !unanswered(plan, mine) ? 'sent' : 'answer';
    }
    // 決まったあとも、回答を見返せる。出欠が変わったら、幹事が直せる
    if (plan.decided && view === 'result' && answers.length) return 'result';
    if (plan.decided && !(admin && view === 'answer')) return 'decided';
    if (view === 'answer' && (admin || !closed)) return 'answer';
    if (view === 'sent' && mine) return 'sent';
    if (view === 'result' && (admin || answers.length)) return 'result';
    if (admin) return 'result';
    if (closed) return mine ? 'result' : 'closed';
    return mine && !unanswered(plan, mine) ? 'result' : 'answer';
  }
  const view = current();
  const target = place.answer && admin ? place.answer : (mine?.id ?? '');
  const screen = () => {
    switch (view) {
      case 'answer':
        return (
          <AnswerView
            key={target}
            {...props}
            target={target}
            onSend={(input) => send(input, target)}
          />
        );
      case 'sent':
        return <SentView {...props} />;
      case 'closed':
        return <ClosedView {...props} />;
      case 'decided':
        return <DecidedView {...props} />;
      case 'people':
        return <PeopleView {...props} {...people} />;
      case 'settings':
        return (
          <SettingsView
            {...props}
            adminLink={() =>
              `${publicOrigin()}${href(`/e/${access.id}`)}#${access.key}.${access.admin}`
            }
            onDelete={async () => {
              try {
                await deleteSchedule(access);
              } catch (error) {
                toast.error(m.errors[errorCode(error)]);
                return;
              }
              forgetEvent(access.id);
              toast.success(m.settings.removed);
              router.push(href('/list'));
            }}
          />
        );
      case 'slots':
        return <EditSlots {...props} />;
      case 'details':
        return <EditDetails {...props} />;
      default:
        return answers.length ? (
          <ResultView {...props} {...people} closed={closed} />
        ) : (
          <EmptyResult {...props} />
        );
    }
  };
  return (
    <Shell
      steps={
        admin
          ? {
              current: view === 'slots' ? 0 : view === 'decided' ? 2 : 1,
              onSelect: {
                0: plan.decided ? undefined : () => show('slots'),
                1: plan.decided && !answers.length ? undefined : () => show('result'),
                2: plan.decided ? () => show('decided') : undefined,
              },
            }
          : undefined
      }
    >
      {screen()}
    </Shell>
  );
}

function Broken({ failure, onRetry }: { failure: Failure; onRetry: () => void }) {
  const { messages: m, href } = useI18n();
  const router = useRouter();
  if (failure === 'offline')
    return (
      <Shell>
        <Screen
          smile={0}
          stage={<PageTitle title={m.broken.offline}>{m.errors.offline}</PageTitle>}
          dock={
            <Dock>
              <Button variant="dock" size="lg" onClick={onRetry}>
                {m.broken.retry}
              </Button>
            </Dock>
          }
        />
      </Shell>
    );
  const address = `${new URL(publicOrigin()).host}/…${window.location.pathname.slice(-8)}`;
  return (
    <Shell>
      <Screen
        smile={0}
        stage={
          <>
            <BrandIcon bare mood="sad" className="mb-g3 size-[3.4375rem]" />
            <PageTitle title={m.broken.title}>
              {failure === 'cut' ? m.broken.cut : m.broken.gone}
            </PageTitle>
            {failure === 'cut' && (
              <div className="mt-g4 flex flex-col gap-g2">
                <span className="text-note">{m.broken.check}</span>
                <p className="rounded-control bg-paper p-g3 wrap-anywhere">
                  {address}
                  <span className="ms-g1 inline-block rounded-lg border border-dashed border-main px-g2 text-note font-bold">
                    {m.broken.missing}
                  </span>
                </p>
              </div>
            )}
          </>
        }
      >
        <Panel className="flex flex-col gap-g4">
          {failure === 'cut' && (
            <div className="flex flex-col gap-g2">
              <h2 className="text-head font-extrabold">{m.broken.how}</h2>
              <p>{m.broken.howText}</p>
            </div>
          )}
          <div className="flex flex-col gap-g1">
            {failure === 'cut' && <strong>{m.broken.still}</strong>}
            <p className="text-note text-muted">{m.broken.stillText}</p>
          </div>
        </Panel>
        <Actions>
          <Button variant="outline" onClick={() => router.push(href('/'))}>
            <CalendarPlus className="size-[1.125rem]" aria-hidden="true" />
            {m.site.home}
          </Button>
        </Actions>
      </Screen>
    </Shell>
  );
}
