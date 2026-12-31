'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarPlus, Link2 } from 'lucide-react';
import { Eyes } from '@/components/brand';
import { Dock, Footer, Invite, Screen, SendLabel, useCopy, useSend } from '@/components/shell';
import { BigDate, useTimes } from '@/components/slots';
import { Actions, Button, PageTitle, Panel, RowButton, SectionTitle, Sheet } from '@/components/ui';
import { useConfirm } from '@/components/ui/confirm';
import { useI18n } from '@/i18n/context';
import { decidedSlots, withDecided } from '@/lib/domain/plan';
import { calendarEvent, calendarFile, endTime, googleCalendarUrl } from '@/lib/domain/time';
import type { Plan, Slot } from '@/lib/domain/types';
import { addToCalendar, askReview, isApp, publicOrigin } from '@/lib/platform';
import { Attendance, Comments } from './people';
import type { EventProps } from './types';

/** LINE・Facebook・Instagram などの中で開くブラウザ */
const IN_APP = /\bLine\/|FBAN|FBAV|Instagram/;

/** 決まった日と、カレンダーに入れるボタン */
function DayCard({
  id,
  plan,
  slot,
  coming,
  onBlocked,
}: Pick<EventProps, 'id'> & {
  plan: Plan;
  slot: Slot;
  /** 何日か決めたときに出す、来る人の数 */
  coming?: number;
  /** アプリの中のブラウザで、カレンダーに渡せないかもしれないとき */
  onBlocked: () => void;
}) {
  const { messages: m, t } = useI18n();
  const times = useTimes(plan);
  const several = coming !== undefined;
  function download() {
    if (isApp()) {
      addToCalendar(calendarEvent(plan, slot)).catch(() => toast.error(m.errors.server));
      return;
    }
    // 日ごとに別の予定として入るように、番号を分ける
    const uid = slot.id === plan.decided ? id : `${id}-${slot.id}`;
    const url = URL.createObjectURL(
      new Blob([calendarFile(plan, slot, uid)], { type: 'text/calendar;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hidori.ics';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    // アプリの中のブラウザは、ファイルを渡せずに無反応で終わることがある
    if (IN_APP.test(navigator.userAgent)) onBlocked();
  }
  return (
    <div className={several ? 'mt-g4' : 'mt-g3'}>
      <BigDate slot={slot} size={several ? 'hero' : 'mega'} />
      {slot.date && (
        <p className="mt-g2 text-head font-extrabold">
          {slot.time
            ? `${slot.time} – ${slot.end ?? endTime(slot.time, plan.minutes)}`
            : m.common.allDay}
        </p>
      )}
      {times.local(slot) && <p className="text-note">{times.local(slot)}</p>}
      {several && <p className="text-note">{t(m.decided.coming, { count: coming })}</p>}
      {slot.date && (
        <div
          role="group"
          aria-label={m.decided.calendar}
          className="mt-g3 flex flex-wrap items-center justify-center gap-g2"
        >
          <span className="w-full text-note">{m.decided.calendar}</span>
          <Button asChild variant="paper">
            <a href={googleCalendarUrl(plan, slot)} target="_blank" rel="noopener noreferrer">
              <CalendarPlus className="size-[1.125rem]" aria-hidden="true" />
              {m.decided.google}
            </a>
          </Button>
          <Button variant="paper" onClick={download}>
            <CalendarPlus className="size-[1.125rem]" aria-hidden="true" />
            {isApp() ? m.decided.device : m.decided.apple}
          </Button>
        </div>
      )}
    </div>
  );
}

export function DecidedView({ id, data, show, change }: EventProps) {
  const { messages: m, t, slot: slotName } = useI18n();
  const confirm = useConfirm();
  const copy = useCopy();
  const send = useSend();
  const [help, setHelp] = useState(false);
  const { plan, answers, admin, hidden } = data;
  const days = decidedSlots(plan).map((slot) => {
    const having = (mark: 0 | 1 | 2) => answers.filter(({ marks }) => marks[slot.id] === mark);
    const groups = [
      { mark: 2, people: having(2) },
      { mark: 1, people: having(1) },
    ] as const;
    // 「たぶん」は数えない。みんなの回答の「行ける人の数」と同じにする
    return { slot, groups, count: groups[0].people.length };
  });
  const several = days.length > 1;
  // 参加者には、自分のほかに答えた人がいることを出さない
  const secret = hidden && !admin;
  const text = [
    ...(several
      ? [
          t(m.send.decidedDays, { title: plan.title }),
          ...days.map(({ slot }) => `・${slotName(slot)}`),
        ]
      : [t(m.send.decidedText, { title: plan.title, slot: slotName(days[0].slot) })]),
    plan.memo,
  ]
    .filter(Boolean)
    .join('\n');
  const stage = (
    <div className="text-center">
      <Eyes />
      <PageTitle small event={plan.title} title={m.decided.title}>
        {admin ? m.decided.lead : m.decided.guestLead}
      </PageTitle>
      {days.map(({ slot, count }) => (
        <DayCard
          key={slot.id}
          id={id}
          plan={plan}
          slot={slot}
          coming={several && !secret ? count : undefined}
          onBlocked={() => setHelp(true)}
        />
      ))}
    </div>
  );
  const calendarHelp = (
    <Sheet open={help} onClose={() => setHelp(false)} title={m.decided.helpTitle}>
      <p>{m.decided.helpText}</p>
      <Actions>
        <Button
          onClick={() =>
            void copy(`${publicOrigin()}${window.location.pathname}${window.location.hash}`)
          }
        >
          <Link2 className="size-[1.125rem]" aria-hidden="true" />
          {m.decided.helpCopy}
        </Button>
      </Actions>
    </Sheet>
  );
  const people = !secret && (
    <Panel className="flex flex-col gap-g3">
      <SectionTitle
        title={m.decided.people}
        note={several ? '' : t(m.common.people, { count: days[0].count })}
      />
      {days.map(({ slot, groups, count }) => (
        <div key={slot.id} className="flex flex-col gap-g2">
          {several && (
            <h3 className="flex justify-between gap-g2 font-bold">
              {slotName(slot)}
              <span className="shrink-0">{t(m.common.people, { count })}</span>
            </h3>
          )}
          <Attendance groups={groups} />
        </div>
      ))}
    </Panel>
  );
  if (!admin)
    return (
      <Screen smile={1} stage={stage}>
        {calendarHelp}
        {plan.memo && (
          <Panel className="flex flex-col gap-g2">
            <SectionTitle title={m.decided.memo} />
            <p className="whitespace-pre-line wrap-anywhere">{plan.memo}</p>
          </Panel>
        )}
        {people}
        <Comments data={data} />
        {answers.length > 0 && !secret && (
          <Actions>
            <Button variant="outline" onClick={() => show('result')}>
              {m.sent.view}
            </Button>
          </Actions>
        )}
        <p className="text-note text-muted">{m.decided.guestNote}</p>
        <Invite />
        <Footer />
      </Screen>
    );
  return (
    <Screen
      smile={1}
      stage={stage}
      dock={
        <Dock>
          <Button
            variant="dock"
            size="lg"
            onClick={async () => {
              const link = `${publicOrigin()}${window.location.pathname}${window.location.hash}`;
              // 幹事の用事が済んだところで、評価を頼む
              if (await send(`${text}\n${link}`)) void askReview();
            }}
          >
            <SendLabel copy={m.decided.copy} />
          </Button>
        </Dock>
      }
    >
      {calendarHelp}
      <Panel className="flex flex-col gap-g3">
        <SectionTitle title={m.decided.tell} />
        <p className="rounded-panel rounded-br-none bg-canvas p-g3 text-note whitespace-pre-line wrap-anywhere">
          {text}
        </p>
      </Panel>
      {people}
      <Comments data={data} />
      <Panel className="pt-g1">
        {answers.length > 0 && plan.slots.length > days.length && (
          <RowButton title={m.decided.more} onClick={() => show('result')} />
        )}
        <RowButton title={m.result.settings} onClick={() => show('settings')} />
      </Panel>
      <Actions>
        <Button
          variant="quiet"
          size="sm"
          className="pe-0"
          onClick={async () => {
            const accepted = await confirm({
              title: m.decided.undoTitle,
              text: m.decided.undoText,
              action: m.decided.undo,
            });
            if (accepted && (await change(withDecided(plan, [])))) show('result');
          }}
        >
          {m.decided.undo}
        </Button>
      </Actions>
    </Screen>
  );
}
