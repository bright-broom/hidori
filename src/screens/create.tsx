'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Briefcase, Plane, Utensils } from 'lucide-react';
import { DatePicker } from '@/components/date-picker';
import { invitationText } from '@/components/event/invitation';
import { AddField, OptionFields } from '@/components/options';
import { Footer, Loading, Shell, Split, Steps } from '@/components/shell';
import { commonTime } from '@/components/slots';
import {
  Actions,
  Button,
  Field,
  PageTitle,
  Panel,
  RowButton,
  SectionTitle,
  TextInput,
  Warning,
} from '@/components/ui';
import { useI18n } from '@/i18n/context';
import { createSchedule, errorCode, type ErrorCode } from '@/lib/api';
import { newId, newSecret } from '@/lib/crypto';
import { deviceZone, firstDate, isPast, today, usualDeadline } from '@/lib/domain/time';
import { LIMITS } from '@/lib/domain/types';
import { isOccasion, occasions } from '@/lib/occasions';
import { canShare, publicOrigin, shareText } from '@/lib/platform';
import { clearDraft, loadDraft, saveDraft, saveEvent, type Draft } from '@/lib/store';

export function CreateScreen() {
  const i18n = useI18n();
  const { messages: m, t, href, day, from } = i18n;
  const { presets } = m.create;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [options, setOptions] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | ErrorCode>('idle');
  // 返事が届かずに送り直しても、同じ日程として扱われるように番号と鍵を変えない
  const access = useRef<{ id: string; key: string; admin: string } | null>(null);
  useEffect(() => {
    const now = today();
    const saved = loadDraft();
    const slots = (saved?.slots ?? []).filter(({ date, time }) => !date || !isPast(date, time));
    // 印のない前の下書きでも、「なし」は自分で選んだもの。過ぎた期限は決め直す
    const ownDeadline =
      !!saved && (saved.deadline ? !!saved.ownDeadline && saved.deadline >= now : true);
    const wanted = new URLSearchParams(window.location.search).get('for') ?? '';
    // 用途別のページから来たら、名前と時刻を入れておく。作りかけがあれば、そちらを残す
    const preset = isOccasion(wanted) && !saved?.title && !slots.length ? wanted : null;
    if (wanted) window.history.replaceState(null, '', window.location.pathname);
    setDraft({
      title: '',
      memo: '',
      minutes: 120,
      times: ['19:00'],
      ...saved,
      ownDeadline,
      deadline: ownDeadline ? saved.deadline : usualDeadline(slots, now),
      slots,
      ...(preset && { title: presets[preset], times: occasions[preset].times }),
    });
  }, [presets]);
  if (!draft)
    return (
      <Shell>
        <Loading />
      </Shell>
    );
  function update(patch: Partial<Draft>) {
    const next = { ...draft!, ...patch };
    if (!next.ownDeadline) next.deadline = usualDeadline(next.slots, today());
    setDraft(next);
    saveDraft(next);
  }
  function show(next: boolean) {
    setOptions(next);
    window.scrollTo(0, 0);
  }
  async function send() {
    const title = draft!.title.trim();
    access.current ??= { id: newId(), key: newSecret(), admin: newSecret() };
    const { id, key, admin } = access.current;
    const { memo, deadline, minutes, expected, slots } = draft!;
    setState('sending');
    try {
      await createSchedule(access.current, {
        title,
        memo: memo.trim(),
        deadline,
        minutes,
        expected,
        slots,
        zone: deviceZone(),
        decided: '',
      });
    } catch (error) {
      setState(errorCode(error));
      return;
    }
    saveEvent(id, { key, admin, title, deadline });
    clearDraft();
    // 1回押すだけで送れるようにする。開けなかったときは、次の画面のボタンから送れる
    if (canShare())
      await shareText(
        `${invitationText(i18n, { title, deadline })}\n${publicOrigin()}${href(`/e/${id}`)}#${key}`,
      );
    // 日程のページは番号ごとの書き出しを持たないので、ページごと移る
    window.location.assign(href(`/e/${id}#${key}`));
  }
  const shared = commonTime(draft.slots);
  const reason = !draft.title.trim()
    ? m.create.needName
    : draft.slots.length
      ? ''
      : m.create.needSlot;
  const kinds: readonly { label: string; icon: typeof Utensils }[] = [
    { label: m.create.meal, icon: Utensils },
    { label: m.create.trip, icon: Plane },
    { label: m.create.meeting, icon: Briefcase },
  ];
  return (
    <Shell>
      <Steps
        current={0}
        overview={{
          title: draft.title || m.create.title,
          label: m.steps.dates,
          value: String(draft.slots.length),
          note: shared === null ? '' : t(m.common.every, { time: from(shared) }),
        }}
      >
        {options ? (
          <>
            <PageTitle title={m.options.title}>{m.options.lead}</PageTitle>
            <OptionFields
              value={draft}
              first={firstDate(draft.slots)}
              onChange={(patch) =>
                update('deadline' in patch ? { ...patch, ownDeadline: true } : patch)
              }
            />
            <Panel className="flex flex-col gap-g4">
              <AddField
                id="other-time"
                type="time"
                label={m.options.time}
                onAdd={(time) => {
                  update({ times: [...new Set([...draft.times, time])] });
                  show(false);
                }}
              />
              <AddField
                id="other-text"
                label={m.options.text}
                placeholder={m.options.textPlaceholder}
                onAdd={(text) => {
                  if (draft.slots.length < LIMITS.slots)
                    update({ slots: [...draft.slots, { id: newId(), date: '', time: '', text }] });
                  show(false);
                }}
              />
            </Panel>
            <Actions>
              <Button size="lg" onClick={() => show(false)}>
                <ArrowLeft className="size-[1.125rem]" aria-hidden="true" />
                {m.options.back}
              </Button>
            </Actions>
          </>
        ) : (
          <>
            <PageTitle title={m.create.title}>{m.create.lead}</PageTitle>
            <Split
              main={
                <>
                  <Panel className="flex flex-col gap-g2 xl:hidden">{nameField()}</Panel>
                  <Panel className="flex flex-col gap-g2">
                    <SectionTitle
                      title={m.create.dates}
                      note={t(m.create.slots, { count: draft.slots.length })}
                    />
                    <DatePicker
                      slots={draft.slots}
                      times={draft.times}
                      onSlots={(slots) => update({ slots })}
                      onTimes={(times) => update({ times })}
                      onOther={() => show(true)}
                    />
                  </Panel>
                </>
              }
              side={
                <>
                  <Panel className="hidden flex-col gap-g2 xl:flex">{nameField('wide-')}</Panel>
                  <Panel className="py-0">
                    <RowButton
                      title={m.create.options}
                      note={
                        draft.deadline
                          ? t(m.create.until, { day: day(draft.deadline) })
                          : m.settings.noDeadline
                      }
                      onClick={() => show(true)}
                    />
                  </Panel>
                  {state !== 'idle' && state !== 'sending' && (
                    <Warning title={m.answer.failed}>
                      <p className="text-note">{m.errors[state]}</p>
                    </Warning>
                  )}
                  <Actions>
                    <span className="text-note text-muted">{reason}</span>
                    <Button
                      size="lg"
                      disabled={!!reason || state === 'sending'}
                      onClick={() => void send()}
                    >
                      {state === 'sending'
                        ? m.create.sending
                        : canShare()
                          ? m.create.send
                          : m.create.make}
                      <ArrowRight className="size-[1.125rem]" aria-hidden="true" />
                    </Button>
                  </Actions>
                </>
              }
            />
            <Footer />
          </>
        )}
      </Steps>
    </Shell>
  );
  function nameField(prefix = '') {
    return (
      <>
        <Field id={`${prefix}title`} label={m.create.name}>
          <TextInput
            id={`${prefix}title`}
            strong
            maxLength={LIMITS.title}
            placeholder={m.create.namePlaceholder}
            value={draft!.title}
            onChange={({ target }) => update({ title: target.value })}
          />
        </Field>
        <div className="flex flex-wrap justify-end gap-g1">
          {kinds.map(({ label, icon: Icon }) => (
            <Button
              key={label}
              variant="soft"
              size="sm"
              className="gap-g1 px-3 disabled:opacity-40"
              // 自分で入れた名前は、押し間違えても消さない
              disabled={!!draft!.title.trim() && !kinds.some((kind) => kind.label === draft!.title)}
              onClick={() => update({ title: label })}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </Button>
          ))}
        </div>
      </>
    );
  }
}
