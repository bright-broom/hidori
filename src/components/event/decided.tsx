'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarPlus, Link2 } from 'lucide-react';
import { DateCard } from '@/components/brand';
import { Column, Footer, Invite, SendLabel, Split, useCopy, useSend } from '@/components/shell';
import { BigDate, useTimes } from '@/components/slots';
import { Actions, Button, PageTitle, Panel, SectionTitle, Sheet } from '@/components/ui';
import { useConfirm } from '@/components/ui/confirm';
import { useI18n } from '@/i18n/context';
import { calendarEvent, calendarFile, endTime, googleCalendarUrl } from '@/lib/domain/time';
import { addToCalendar, askReview, isApp, publicOrigin } from '@/lib/platform';
import { Attendance, Comments } from './people';
import type { EventProps } from './types';

/** LINE・Facebook・Instagram などの中で開くブラウザ */
const IN_APP = /\bLine\/|FBAN|FBAV|Instagram/;

export function DecidedView({ id, data, show, change }: EventProps) {
  const { messages: m, t, slot: slotName } = useI18n();
  const confirm = useConfirm();
  const copy = useCopy();
  const send = useSend();
  const [help, setHelp] = useState(false);
  const { plan, answers, admin } = data;
  const times = useTimes(plan);
  const slot = plan.slots.find((item) => item.id === plan.decided);
  if (!slot) return null;
  const having = (mark: 0 | 1 | 2) => answers.filter(({ marks }) => marks[slot.id] === mark);
  const coming = [
    { mark: 2, people: having(2) },
    { mark: 1, people: having(1) },
  ] as const;
  const text = [t(m.send.decidedText, { title: plan.title, slot: slotName(slot) }), plan.memo]
    .filter(Boolean)
    .join('\n');
  function download() {
    if (isApp()) {
      addToCalendar(calendarEvent(plan, slot!)).catch(() => toast.error(m.errors.server));
      return;
    }
    const url = URL.createObjectURL(
      new Blob([calendarFile(plan, slot!, id)], { type: 'text/calendar;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hidori.ics';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    // アプリの中のブラウザは、ファイルを渡せずに無反応で終わることがある
    if (IN_APP.test(navigator.userAgent)) setHelp(true);
  }
  const hero = (
    <DateCard
      decided
      footer={
        <div className="flex flex-wrap items-end justify-between gap-g3">
          <div>
            {slot.date && (
              <p className="text-head font-extrabold">
                {slot.time ? `${slot.time} – ${endTime(slot.time, plan.minutes)}` : m.common.allDay}
              </p>
            )}
            {times.local(slot) && <p className="text-note">{times.local(slot)}</p>}
          </div>
          {slot.date && (
            <div className="ms-auto flex flex-col items-end gap-g2">
              <span className="text-note">{m.decided.calendar}</span>
              <Actions>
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
              </Actions>
            </div>
          )}
        </div>
      }
    >
      <p className="font-bold wrap-anywhere">{plan.title}</p>
      <div className="mt-g1">
        <BigDate slot={slot} size="mega" />
      </div>
    </DateCard>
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
  const people = (
    <Panel className="flex flex-col gap-g3">
      <SectionTitle
        title={m.decided.people}
        note={t(m.common.people, { count: coming[0].people.length + coming[1].people.length })}
      />
      <Attendance groups={coming} />
    </Panel>
  );
  if (!admin)
    return (
      <Column>
        <PageTitle title={m.decided.title}>{m.decided.guestLead}</PageTitle>
        {hero}
        {calendarHelp}
        {plan.memo && (
          <Panel className="flex flex-col gap-g2">
            <SectionTitle title={m.decided.memo} />
            <p className="whitespace-pre-line wrap-anywhere">{plan.memo}</p>
          </Panel>
        )}
        {people}
        <Comments data={data} />
        {answers.length > 0 && (
          <Actions>
            <Button variant="outline" onClick={() => show('result')}>
              {m.sent.view}
            </Button>
          </Actions>
        )}
        <p className="text-end text-note text-muted">{m.decided.guestNote}</p>
        <Invite />
        <Footer />
      </Column>
    );
  return (
    <>
      <PageTitle title={m.decided.title}>{m.decided.lead}</PageTitle>
      {hero}
      {calendarHelp}
      <Split
        main={
          <Panel className="flex flex-col gap-g3">
            <SectionTitle title={m.decided.tell} />
            <p className="rounded-control bg-soft p-g3 text-note whitespace-pre-line wrap-anywhere">
              {text}
            </p>
            <Actions>
              <Button
                onClick={async () => {
                  const link = `${publicOrigin()}${window.location.pathname}${window.location.hash}`;
                  // 幹事の用事が済んだところで、評価を頼む
                  if (await send(`${text}\n${link}`)) void askReview();
                }}
              >
                <SendLabel copy={m.decided.copy} />
              </Button>
            </Actions>
          </Panel>
        }
        side={
          <>
            {people}
            <Comments data={data} />
          </>
        }
      />
      <Actions>
        <Button variant="quiet" size="sm" onClick={() => show('settings')}>
          {m.result.settings}
        </Button>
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
            if (accepted && (await change({ ...plan, decided: '' }))) show('result');
          }}
        >
          {m.decided.undo}
        </Button>
      </Actions>
    </>
  );
}
