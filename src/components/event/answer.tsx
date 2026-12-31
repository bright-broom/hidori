'use client';
import { useState } from 'react';
import { ChevronRight, LockKeyhole } from 'lucide-react';
import { Dock, Footer, Invite, Screen } from '@/components/shell';
import { DateTile, useTimes } from '@/components/slots';
import {
  Avatar,
  Button,
  Crowd,
  Field,
  MarkIcon,
  MarkSwitch,
  PageTitle,
  Panel,
  StageInput,
  Tap,
  TextInput,
  Warning,
} from '@/components/ui';
import { useI18n } from '@/i18n/context';
import { errorCode, type ErrorCode } from '@/lib/api';
import { unanswered } from '@/lib/domain/plan';
import { LIMITS, type AnswerInput, type Mark } from '@/lib/domain/types';
import {
  clearAnswerDraft,
  lastName,
  loadAnswerDraft,
  saveAnswerDraft,
  saveName,
} from '@/lib/store';
import type { EventProps } from './types';

/** どの日程かを、いちばん上で伝える */
function EventHead({
  data,
  note,
  onView,
}: Pick<EventProps, 'data'> & {
  note?: string;
  /** 押すと、みんなの回答を見る */
  onView?: () => void;
}) {
  const { messages: m, t, fullDay } = useI18n();
  const { plan, answers, hidden, admin } = data;
  const secret = hidden && !admin;
  const crowd = (
    <>
      <Crowd people={answers.map(({ name }, index) => ({ name, index }))} />
      {t(m.answer.answered, { count: answers.length })}
    </>
  );
  return (
    <>
      <h1 className="text-title font-extrabold wrap-anywhere">{plan.title}</h1>
      {plan.memo && (
        <p className="mt-g1 text-note whitespace-pre-line wrap-anywhere">{plan.memo}</p>
      )}
      <div className="mt-g1 flex min-h-11 flex-wrap items-center justify-between gap-x-g2 text-note">
        <span>
          {note ?? (plan.deadline ? t(m.answer.until, { day: fullDay(plan.deadline) }) : '')}
        </span>
        {answers.length > 0 &&
          !secret &&
          (onView ? (
            <Tap onClick={onView} className="flex min-h-11 items-center gap-g2 font-bold">
              {crowd}
              <ChevronRight className="size-4" aria-hidden="true" />
            </Tap>
          ) : (
            <span className="flex items-center gap-g2">{crowd}</span>
          ))}
      </div>
      {secret && (
        <p className="mt-g2 flex items-center gap-g2 text-note font-bold">
          <LockKeyhole className="size-4 shrink-0" aria-hidden="true" />
          {m.answer.secret}
        </p>
      )}
    </>
  );
}

export function AnswerView({
  id,
  data,
  mine,
  target,
  show,
  onSend,
}: EventProps & {
  /** 直す回答の番号。新しい回答なら空 */
  target: string;
  onSend: (input: AnswerInput) => Promise<void>;
}) {
  const { messages: m, t, slot: slotName } = useI18n();
  const { plan, answers } = data;
  const times = useTimes(plan);
  const current = answers.find((answer) => answer.id === target);
  // 幹事が代わりに直すときは、自分の下書きと混ぜない
  const own = !target || target === mine;
  const [input, setInput] = useState<AnswerInput>(() => {
    const draft = own ? loadAnswerDraft(id) : null;
    const source = draft ??
      current ?? { name: data.admin ? '' : lastName(), comment: '', marks: {} };
    return { name: source.name, comment: source.comment, marks: source.marks };
  });
  const [state, setState] = useState<'idle' | 'sending' | ErrorCode>('idle');
  // 幹事がほかの人の回答を直すときは、コメントの見せ方を変えない
  const open = !data.hidden && (own || !!current?.open);
  const left = unanswered(plan, input);
  const name = input.name.trim();
  const same = answers.some((answer) => answer.name === name && answer.id !== target);
  const labels: Record<Mark, string> = { 2: m.answer.yes, 1: m.answer.maybe, 0: m.answer.no };
  function update(patch: Partial<AnswerInput>) {
    const next = { ...input, ...patch };
    setInput(next);
    if (own) saveAnswerDraft(id, next);
  }
  const filled = (mark: Mark, all: boolean) =>
    Object.fromEntries(
      plan.slots.map((slot) => [slot.id, (all ? undefined : input.marks[slot.id]) ?? mark]),
    );
  const fill = (mark: Mark, all: boolean) => update({ marks: filled(mark, all) });
  /** 足りないものがあれば、そこへ連れていく。行ける日だけ選んであれば、残りを×にして送る */
  function submit() {
    if (!name || same) {
      document.getElementById('name')?.focus();
      return;
    }
    if (!begun) {
      document.getElementById('marks')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    const marks = filled(0, false);
    if (left) update({ marks });
    void send(marks);
  }
  const begun = left < plan.slots.length;
  async function send(marks = input.marks) {
    if (state === 'sending') return;
    setState('sending');
    try {
      await onSend({
        name,
        comment: input.comment.trim(),
        open,
        marks: Object.fromEntries(plan.slots.map((slot) => [slot.id, marks[slot.id]])),
      });
      if (own) {
        clearAnswerDraft(id);
        if (!data.admin) saveName(name);
      }
    } catch (error) {
      setState(errorCode(error));
    }
  }
  const failed = state !== 'idle' && state !== 'sending';
  const ready = !!name && !same && begun;
  const reason = !name
    ? m.answer.needName
    : same
      ? m.answer.otherName
      : left
        ? t(begun ? m.answer.leftShort : m.answer.left, { count: left })
        : name;
  const label = failed
    ? m.answer.retry
    : left && ready
      ? t(m.answer.sendRest, { count: left })
      : current
        ? m.answer.update
        : m.answer.submit;
  return (
    <form
      noValidate
      className="flex flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Screen
        smile={(name ? 0.2 : 0) + 0.8 * (1 - left / plan.slots.length)}
        stage={
          <>
            <EventHead data={data} onView={own ? () => show('result') : undefined} />
            {current && !own && (
              <p className="mt-g2 font-bold">{t(m.answer.editing, { name: current.name })}</p>
            )}
            {current && own && unanswered(plan, current) > 0 && (
              <p className="mt-g2 font-bold">{m.answer.added}</p>
            )}
            <StageInput
              label={m.answer.name}
              id="name"
              autoComplete="nickname"
              enterKeyHint="done"
              maxLength={LIMITS.name}
              placeholder={m.answer.namePlaceholder}
              aria-invalid={same || undefined}
              aria-describedby={same ? 'name-error' : undefined}
              value={input.name}
              onChange={({ target: { value } }) => update({ name: value })}
              // 決定キーでは送らず、キーボードだけを閉じる
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                event.preventDefault();
                event.currentTarget.blur();
              }}
            />
            {same && (
              <p id="name-error" className="mt-g2 text-note font-bold">
                {m.answer.sameName}
              </p>
            )}
          </>
        }
        dock={
          <Dock info={reason}>
            {(current || data.admin) && (
              <Button
                variant="ghost"
                size="lg"
                className="px-g2"
                onClick={() => {
                  if (own) clearAnswerDraft(id);
                  show('result');
                }}
              >
                {m.common.cancel}
              </Button>
            )}
            <Button
              type="submit"
              variant={ready ? 'dock' : 'dim'}
              size="lg"
              disabled={state === 'sending'}
            >
              {state === 'sending' ? m.answer.sending : label}
            </Button>
          </Dock>
        }
      >
        {failed && (
          <Warning title={m.answer.failed}>
            <p className="text-note">
              {own && m.answer.failedKept} {m.errors[state]}
            </p>
          </Warning>
        )}
        <div id="marks">
          <div className="mb-g1 flex items-center justify-between gap-g2">
            <div>
              <h2 className="text-head font-extrabold">{m.answer.availability}</h2>
              {times.heading && <p className="text-note text-muted">{times.heading}</p>}
            </div>
            <div className="flex gap-g1">
              <Button
                variant="outline"
                size="sm"
                className="gap-g1 rounded-full px-g3"
                aria-label={m.answer.allYesLabel}
                onClick={() => fill(2, true)}
              >
                {m.answer.allYes}
                <MarkIcon mark={2} />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-g1 rounded-full px-g3"
                aria-label={m.answer.restNoLabel}
                onClick={() => fill(0, false)}
              >
                {m.answer.restNo}
                <MarkIcon mark={0} />
              </Button>
            </div>
          </div>
          {times.zoneNote && <p className="mb-g2 text-note text-muted">{times.zoneNote}</p>}
          <ul>
            {plan.slots.map((slot) => (
              <li key={slot.id} className="flex items-center justify-between gap-g2 py-g1">
                <span className="min-w-0 flex-1">
                  {slot.date ? (
                    <DateTile slot={slot} start />
                  ) : (
                    <span className="font-bold wrap-anywhere">{slot.text}</span>
                  )}
                  {(times.of(slot) || times.local(slot)) && (
                    <span className="block text-note leading-snug text-muted">
                      {times.of(slot)} {times.local(slot)}
                    </span>
                  )}
                </span>
                <MarkSwitch
                  label={slotName(slot)}
                  labels={labels}
                  value={input.marks[slot.id]}
                  onChange={(mark) => update({ marks: { ...input.marks, [slot.id]: mark } })}
                />
              </li>
            ))}
          </ul>
        </div>
        <Panel>
          <Field
            id="comment"
            label={m.answer.comment}
            hint={
              open ? m.answer.commentHint : data.hidden ? m.answer.commentSecret : m.common.optional
            }
          >
            <TextInput
              id="comment"
              enterKeyHint="done"
              maxLength={LIMITS.comment}
              placeholder={m.answer.commentPlaceholder}
              value={input.comment}
              onChange={({ target: { value } }) => update({ comment: value })}
            />
          </Field>
        </Panel>
        {!data.admin && <Footer />}
      </Screen>
    </form>
  );
}

export function SentView({ data, mine, show }: EventProps) {
  const { messages: m, t } = useI18n();
  const secret = data.hidden && !data.admin;
  const times = useTimes(data.plan);
  const index = data.answers.findIndex(({ id }) => id === mine);
  const answer = data.answers[index];
  const labels: Record<Mark, string> = { 2: m.answer.yes, 1: m.answer.maybe, 0: m.answer.no };
  return (
    <Screen
      smile={1}
      stage={
        <PageTitle event={data.plan.title} title={m.sent.title}>
          {secret ? m.sent.secretLead : m.sent.lead}
        </PageTitle>
      }
      dock={
        <Dock>
          <Button variant="ghost" size="lg" onClick={() => show('answer')}>
            {m.sent.edit}
          </Button>
          {!secret && (
            <Button variant="dock" size="lg" onClick={() => show('result')}>
              {m.sent.view}
            </Button>
          )}
        </Dock>
      }
    >
      {answer && (
        <Panel>
          <div className="flex items-center gap-g2">
            <Avatar name={answer.name} index={index} className="size-[2.125rem] text-base" />
            <h2 className="min-w-0 text-head font-extrabold wrap-anywhere">
              {t(m.sent.mine, { name: answer.name })}
            </h2>
          </div>
          <ul className="mt-g2">
            {data.plan.slots.map((slot) => {
              const mark = answer.marks[slot.id];
              return (
                <li key={slot.id} className="flex items-center justify-between gap-g3 py-0.5">
                  {slot.date ? (
                    <span className="flex min-w-0 flex-wrap items-center gap-x-g3">
                      <DateTile slot={slot} start />
                      {times.of(slot) && (
                        <span className="text-note text-muted">{times.of(slot)}</span>
                      )}
                    </span>
                  ) : (
                    <span className="min-w-0 py-2 font-bold wrap-anywhere">{slot.text}</span>
                  )}
                  <span className="flex shrink-0 items-center gap-g2">
                    {mark !== undefined && <MarkIcon mark={mark} className="size-4" />}
                    {mark === undefined ? m.answer.pending : labels[mark]}
                  </span>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
      <p className="text-note text-muted">{m.sent.note}</p>
      <Invite />
    </Screen>
  );
}
export function ClosedView({ data, mine, show }: EventProps) {
  const { messages: m, t, fullDay } = useI18n();
  const answered = data.answers.some(({ id }) => id === mine);
  return (
    <Screen
      smile={0}
      stage={
        <>
          <EventHead data={data} note={m.closed.pending} />
          <h2 className="mt-g2 text-head font-extrabold">{m.closed.title}</h2>
          {data.plan.deadline && (
            <p className="text-note">{t(m.closed.lead, { day: fullDay(data.plan.deadline) })}</p>
          )}
        </>
      }
      dock={
        data.answers.length > 0 &&
        !data.hidden && (
          <Dock>
            <Button variant="dock" size="lg" onClick={() => show('result')}>
              {m.sent.view}
            </Button>
          </Dock>
        )
      }
    >
      {!answered && (
        <Panel className="flex flex-col gap-g2">
          <h2 className="text-head font-extrabold">{m.closed.late}</h2>
          <p className="text-note">{m.closed.lateText}</p>
        </Panel>
      )}
      <Footer />
    </Screen>
  );
}
