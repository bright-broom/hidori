'use client';
import { useState } from 'react';
import { Check, Link2, Pencil } from 'lucide-react';
import { BrandIcon, DateCard } from '@/components/brand';
import { Column, Footer, SendLabel, Split, useCopy, useSend } from '@/components/shell';
import { BigDate, DateTile, useTimes } from '@/components/slots';
import {
  Actions,
  Avatar,
  Button,
  Crowd,
  Disclosure,
  MarkIcon,
  PageTitle,
  Panel,
  RowButton,
  SectionTitle,
} from '@/components/ui';
import { useConfirm } from '@/components/ui/confirm';
import { useI18n } from '@/i18n/context';
import { tally, ties, type Tally } from '@/lib/domain/plan';
import type { Answer, Mark, Slot } from '@/lib/domain/types';
import { publicOrigin, tick } from '@/lib/platform';
import { cn } from '@/lib/utils';
import { PeopleCard } from './people';
import type { EventProps } from './types';

/** この人数から、△×の人をアイコンではなく人数で出す */
const CROWDED = 8;

function useInvitation({ id, data }: Pick<EventProps, 'id' | 'data'>) {
  const { messages: m, t, href, fullDay } = useI18n();
  const link = () => `${publicOrigin()}${href(`/e/${id}`)}${window.location.hash}`;
  const text = [
    t(m.send.text, { title: data.plan.title }),
    ...(data.plan.deadline ? [t(m.send.textUntil, { day: fullDay(data.plan.deadline) })] : []),
  ].join('\n');
  return { link, text };
}
function ShareButtons({
  strong = false,
  ...props
}: Pick<EventProps, 'id' | 'data'> & { strong?: boolean }) {
  const { messages: m } = useI18n();
  const { link, text } = useInvitation(props);
  const copy = useCopy();
  const send = useSend();
  return (
    <Actions>
      <Button variant="paper" onClick={() => void copy(link())}>
        <Link2 className="size-[1.125rem]" aria-hidden="true" />
        {m.send.link}
      </Button>
      <Button
        variant={strong ? 'default' : 'paper'}
        onClick={() => void send(`${text}\n${link()}`)}
      >
        <SendLabel copy={m.send.message} />
      </Button>
    </Actions>
  );
}

function Row({
  row,
  best,
  total,
  open,
  showMust,
  data,
  time,
  onToggle,
  onChoose,
}: {
  row: Tally;
  best: boolean;
  total: number;
  open: boolean;
  /** 「外せない人」は幹事だけに見せる。名指しされた人が気まずくならないように */
  showMust: boolean;
  data: EventProps['data'];
  time: string;
  onToggle: () => void;
  onChoose?: (slot: Slot) => void;
}) {
  const { messages: m, t, slot: slotName, names } = useI18n();
  const labels: Record<Mark, string> = { 2: m.answer.yes, 1: m.answer.maybe, 0: m.answer.no };
  const group = (mark: Mark, people: readonly Answer[]) =>
    people.length > 0 && (
      <span
        role="img"
        aria-label={`${labels[mark]} ${names(people)}`}
        className="flex items-center gap-g1 font-bold"
      >
        <MarkIcon mark={mark} />
        {total >= CROWDED
          ? people.length
          : people.map((person) => (
              <Avatar key={person.id} name={person.name} index={data.answers.indexOf(person)} />
            ))}
      </span>
    );
  const bar: [string, number][] = [
    ['bg-main', row.yes.length],
    ['bg-accent', row.maybe.length],
    ['bg-track', row.no.length + row.pending.length],
  ];
  const detail = (icon: Mark | null, label: string, people: readonly Answer[]) =>
    people.length > 0 && (
      <div className="flex gap-g2 text-note">
        <dt className="flex w-20 shrink-0 items-start gap-g1 font-bold">
          {icon !== null && <MarkIcon mark={icon} className="mt-1 size-3" />}
          {label}
        </dt>
        <dd className="flex min-w-0 flex-wrap gap-x-2.5">
          {people.map((person) => (
            <span key={person.id} className="wrap-anywhere">
              {person.name}
            </span>
          ))}
        </dd>
      </div>
    );
  return (
    <li className="py-g2">
      <Disclosure open={open} onToggle={onToggle}>
        <DateTile slot={row.slot} tone={best ? 'accent' : 'plain'} />
        <span className="flex min-w-0 flex-1 flex-col gap-g2">
          <span className="flex min-h-6 flex-wrap items-center justify-between gap-x-g2">
            <span className="flex items-baseline gap-g2">
              <span className="text-head leading-tight font-extrabold">
                {t(m.common.people, { count: row.yes.length })}
              </span>
              {time && <span className="text-note text-muted">{time}</span>}
            </span>
            <span className="flex flex-wrap items-center gap-x-g3">
              {group(1, row.maybe)}
              {group(0, row.no)}
              {showMust && row.missing.length > 0 && (
                <span className="text-note font-bold">{m.result.required}</span>
              )}
            </span>
          </span>
          <span aria-hidden="true" className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
            {bar.map(
              ([color, count]) =>
                count > 0 && <span key={color} className={color} style={{ flex: count }} />,
            )}
          </span>
        </span>
      </Disclosure>
      {open && (
        <div className="mt-g2 flex flex-col gap-g2 rounded-control bg-canvas p-g3">
          {!row.slot.date && <strong className="wrap-anywhere">{row.slot.text}</strong>}
          <dl className="flex flex-col gap-g2">
            {detail(2, labels[2], row.yes)}
            {detail(1, labels[1], row.maybe)}
            {detail(0, labels[0], row.no)}
            {detail(null, m.answer.pending, row.pending)}
          </dl>
          {onChoose && !best && (
            <Actions>
              <Button
                variant="outline"
                size="sm"
                aria-label={t(m.result.chooseLabel, { slot: slotName(row.slot) })}
                onClick={() => onChoose(row.slot)}
              >
                {m.result.decide}
              </Button>
            </Actions>
          )}
        </div>
      )}
    </li>
  );
}

export function ResultView(
  props: EventProps & {
    onStar: (id: string) => void;
    onRemove: (id: string) => Promise<unknown>;
    closed: boolean;
  },
) {
  const { id, data, mine, show, change, closed } = props;
  const { messages: m, t, slot: slotName, names } = useI18n();
  const confirm = useConfirm();
  const [open, setOpen] = useState('');
  const { plan, answers, admin, must } = data;
  const times = useTimes(plan);
  const rows = tally(plan, answers, must);
  const decided = rows.find(({ slot }) => slot.id === plan.decided);
  // 決まったあとは、いちばん集まれる日ではなく決まった日を目立たせる
  const best = decided ?? rows[0];
  const tied = decided ? 0 : ties(rows) - 1;
  const person = (answer: Answer) => ({ name: answer.name, index: answers.indexOf(answer) });
  const canAnswer = !closed || admin;
  async function decide(slot: Slot) {
    const row = rows.find((item) => item.slot === slot)!;
    const accepted = await confirm({
      title: m.result.confirmTitle,
      text: m.result.confirmText,
      action: m.result.confirm,
      children: (
        <div className="mt-g1 flex flex-col gap-g2 rounded-control bg-canvas p-g3 text-note">
          <strong className="text-base wrap-anywhere">{slotName(slot)}</strong>
          {([2, 1, 0] as const).map((mark) => {
            const people = { 2: row.yes, 1: row.maybe, 0: row.no }[mark];
            return (
              people.length > 0 && (
                <span key={mark} className="flex gap-g2">
                  <MarkIcon mark={mark} className="mt-1 size-3" />
                  <span className="min-w-0 wrap-anywhere">{names(people)}</span>
                </span>
              )
            );
          })}
        </div>
      ),
    });
    if (accepted && (await change({ ...plan, decided: slot.id }))) {
      void tick();
      show('decided');
    }
  }
  const hero = (
    <DateCard
      decided={Boolean(decided)}
      footer={
        <div className="flex flex-wrap items-end justify-between gap-g3">
          {tied > 0 && <p className="w-full text-note">{t(m.result.ties, { count: tied })}</p>}
          <p className="text-note">
            {best.slot.date && <span className="block">{times.single(best.slot)}</span>}
            {times.local(best.slot) && <span className="block">{times.local(best.slot)}</span>}
            <span className="block">
              {t(m.result.ratio, { total: answers.length, count: best.yes.length })}
            </span>
          </p>
          {decided && (
            <Button size="lg" className="shrink-0" onClick={() => show('decided')}>
              {m.result.seeDecision}
            </Button>
          )}
          {admin && !decided && (
            <Button size="lg" className="ms-auto shrink-0" onClick={() => void decide(best.slot)}>
              <Check className="size-[1.125rem]" aria-hidden="true" />
              {m.result.decide}
            </Button>
          )}
        </div>
      }
    >
      <div className="flex min-h-8 items-center justify-between gap-g3">
        <span className="font-bold">
          {decided ? m.result.decided : admin ? m.result.best : m.result.bestSoFar}
        </span>
        <Crowd people={best.yes.map(person)} max={4} />
      </div>
      <div className="mt-g1">
        <BigDate slot={best.slot} size="hero" />
      </div>
    </DateCard>
  );
  const list = (
    <Panel className="pb-g3">
      <SectionTitle title={m.result.rows} note={m.result.rowsNote} />
      <ul className="mt-g1">
        {rows.map((row) => (
          <Row
            key={row.slot.id}
            row={row}
            best={row === best}
            total={answers.length}
            open={open === row.slot.id}
            showMust={admin}
            data={data}
            time={times.of(row.slot)}
            onToggle={() => setOpen(open === row.slot.id ? '' : row.slot.id)}
            onChoose={admin && !decided ? (slot) => void decide(slot) : undefined}
          />
        ))}
      </ul>
      {times.zoneNote && <p className="mt-g2 text-note text-muted">{times.zoneNote}</p>}
    </Panel>
  );
  if (!admin)
    return (
      <Column>
        <PageTitle event={plan.title} title={m.result.title}>
          {decided ? m.result.decidedLead : m.result.guestLead}
        </PageTitle>
        {hero}
        {list}
        {canAnswer && (
          <Actions>
            <Button onClick={() => show('answer')}>
              <Pencil className="size-[1.125rem]" aria-hidden="true" />
              {mine ? m.result.editMine : m.result.mine}
            </Button>
          </Actions>
        )}
        <Footer />
      </Column>
    );
  return (
    <>
      <PageTitle event={plan.title} title={m.result.title}>
        {decided ? m.result.decidedLead : m.result.lead}
      </PageTitle>
      {hero}
      <Split
        main={list}
        side={
          <>
            <Panel className="py-0 xl:hidden">
              <RowButton
                title={m.result.people}
                note={t(m.common.people, { count: answers.length })}
                onClick={() => show('people')}
              />
            </Panel>
            <div className="hidden xl:block">
              <PeopleCard {...props} />
            </div>
            <Panel className="py-0">
              <RowButton
                title={mine ? m.result.editMine : m.result.mine}
                onClick={() => show('answer')}
              />
            </Panel>
            {!decided && (
              <div className="flex flex-col items-end gap-g2 pt-g1">
                <span className="text-note text-muted">{m.send.more}</span>
                <ShareButtons id={id} data={data} />
              </div>
            )}
            <Actions>
              <Button variant="quiet" size="sm" className="px-0" onClick={() => show('settings')}>
                {m.result.settings}
              </Button>
            </Actions>
          </>
        }
      />
    </>
  );
}

/** 幹事が見る、まだ回答がない画面 */
export function EmptyResult({ id, data, show }: EventProps) {
  const { messages: m, t } = useI18n();
  const { text } = useInvitation({ id, data });
  const { plan } = data;
  const times = useTimes(plan);
  return (
    <>
      <PageTitle event={plan.title} title={m.result.title}>
        {m.send.emptyLead}
      </PageTitle>
      <Panel tone="accent" className="flex flex-col gap-g3">
        <div className="flex items-center gap-g3">
          <BrandIcon bare mood="wait" />
          <h2 className="text-head font-extrabold">{m.send.empty}</h2>
        </div>
        <p className="rounded-control bg-paper p-g3 text-note whitespace-pre-line wrap-anywhere">
          {text}
          <span className="block text-muted">{m.send.plusLink}</span>
        </p>
        <ShareButtons id={id} data={data} strong />
      </Panel>
      <Panel className={cn('flex flex-col gap-g3 pb-g2')}>
        <SectionTitle
          title={t(m.create.slots, { count: plan.slots.length })}
          note={times.heading}
        />
        <div className="flex flex-wrap gap-g2">
          {plan.slots.map((slot) => (
            <DateTile key={slot.id} slot={slot} tone="soft" />
          ))}
        </div>
        <Actions>
          <Button variant="quiet" size="sm" className="px-0" onClick={() => show('slots')}>
            {m.settings.slots}
          </Button>
        </Actions>
      </Panel>
      <Panel className="py-0">
        <RowButton title={m.result.mine} onClick={() => show('answer')} />
      </Panel>
      <Actions>
        <Button variant="quiet" size="sm" className="px-0" onClick={() => show('settings')}>
          {m.result.settings}
        </Button>
      </Actions>
    </>
  );
}
