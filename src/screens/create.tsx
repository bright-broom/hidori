'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { DatePicker } from '@/components/date-picker';
import { invitationText } from '@/components/event/invitation';
import { AddField, AddTime, OptionFields } from '@/components/options';
import { Dock, Footer, Loading, Screen, Shell } from '@/components/shell';
import { Button, PageTitle, Panel, RowButton, Sheet, StageInput, Warning } from '@/components/ui';
import { useI18n } from '@/i18n/context';
import { createSchedule, errorCode, type ErrorCode } from '@/lib/api';
import { newId, newSecret } from '@/lib/crypto';
import { deviceZone, firstDate, isPast, today, usualDeadline } from '@/lib/domain/time';
import { LIMITS } from '@/lib/domain/types';
import { isOccasion, occasions } from '@/lib/occasions';
import { canShare, publicOrigin, shareText } from '@/lib/platform';
import { clearDraft, loadDraft, saveDraft, saveEvent, type Draft } from '@/lib/store';
import { cn } from '@/lib/utils';

export function CreateScreen() {
  const i18n = useI18n();
  const { messages: m, t, href, day } = i18n;
  const { presets } = m.create;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [sheet, setSheet] = useState<'' | 'options' | 'time'>('');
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
  async function send() {
    const title = draft!.title.trim();
    access.current ??= { id: newId(), key: newSecret(), admin: newSecret() };
    const { id, key, admin } = access.current;
    const { memo, deadline, minutes, expected, slots, hidden = false } = draft!;
    setState('sending');
    try {
      const plan = { title, memo: memo.trim(), deadline, minutes, expected, slots };
      await createSchedule(access.current, { ...plan, zone: deviceZone(), decided: '' }, hidden);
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
  const named = !!draft.title.trim();
  const count = draft.slots.length;
  const ready = named && count > 0;
  const kinds: readonly string[] = [m.create.meal, m.create.trip, m.create.meeting];
  const deadline = draft.deadline
    ? t(m.create.until, { day: day(draft.deadline) })
    : m.settings.noDeadline;
  /** 足りないものがあれば、そこへ連れていく */
  function next() {
    if (ready) return void send();
    const target = document.getElementById(named ? 'dates' : 'title');
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (!named) target?.focus({ preventScroll: true });
  }
  return (
    <Shell>
      <Screen
        smile={(named ? 0.25 : 0) + Math.min(count, 3) * 0.25}
        stage={
          <>
            <PageTitle title={m.create.title}>{m.create.lead}</PageTitle>
            <StageInput
              label={m.create.name}
              id="title"
              className="mt-g2"
              autoComplete="off"
              maxLength={LIMITS.title}
              placeholder={m.create.name}
              value={draft.title}
              onChange={({ target }) => update({ title: target.value })}
            >
              {/* 自分で名前を入れたら、近道は畳む */}
              {(!named || kinds.includes(draft.title)) && (
                <div className="flex gap-1 pb-1">
                  {kinds.map((kind) => (
                    <Button
                      key={kind}
                      variant={kind === draft.title ? 'default' : 'paper'}
                      size="sm"
                      className="rounded-full px-g3"
                      aria-pressed={kind === draft.title}
                      onClick={() => update({ title: kind })}
                    >
                      {kind}
                    </Button>
                  ))}
                </div>
              )}
            </StageInput>
          </>
        }
        dock={
          <Dock
            info={
              <>
                {count > 0 && t(m.create.slots, { count })}
                <span className={cn('block', count > 0 && 'font-normal')}>
                  {!named ? m.create.needName : count ? deadline : m.create.needSlot}
                </span>
              </>
            }
          >
            <Button
              variant={ready ? 'dock' : 'dim'}
              size="lg"
              disabled={state === 'sending'}
              onClick={next}
            >
              {state === 'sending' ? m.create.sending : canShare() ? m.create.send : m.create.make}
              <ArrowRight className="size-[1.125rem]" aria-hidden="true" />
            </Button>
          </Dock>
        }
      >
        {state !== 'idle' && state !== 'sending' && (
          <Warning title={m.answer.failed}>
            <p className="text-note">{m.errors[state]}</p>
          </Warning>
        )}
        <section id="dates">
          <h2 className="sr-only">{m.create.dates}</h2>
          <DatePicker
            slots={draft.slots}
            times={draft.times}
            onSlots={(slots) => update({ slots })}
            onTimes={(times) => update({ times })}
            onOther={() => setSheet('time')}
          />
        </section>
        <Panel className="pt-g1">
          <RowButton title={m.create.options} note={deadline} onClick={() => setSheet('options')} />
        </Panel>
        <Footer />
      </Screen>
      <Sheet open={sheet === 'options'} onClose={() => setSheet('')} title={m.options.title}>
        <p className="-mt-g2 text-note text-muted">{m.options.lead}</p>
        <OptionFields
          value={draft}
          first={firstDate(draft.slots)}
          onChange={(patch) =>
            update('deadline' in patch ? { ...patch, ownDeadline: true } : patch)
          }
        />
        <div className="sticky bottom-0 -mx-g4 -mb-[max(2.125rem,env(safe-area-inset-bottom))] bg-paper px-g4 pt-g2 pb-[max(0.8125rem,env(safe-area-inset-bottom))] sm:-mb-g4">
          <Button size="lg" className="w-full" onClick={() => setSheet('')}>
            {m.options.back}
          </Button>
        </div>
      </Sheet>
      <Sheet open={sheet === 'time'} onClose={() => setSheet('')} title={m.create.otherTitle}>
        <AddTime
          id="other-time"
          onAdd={(time) => {
            update({ times: [...new Set([...draft.times, time])] });
            setSheet('');
          }}
        />
        <AddField
          id="other-text"
          label={m.options.text}
          placeholder={m.options.textPlaceholder}
          onAdd={(text) => {
            if (draft.slots.length < LIMITS.slots)
              update({ slots: [...draft.slots, { id: newId(), date: '', time: '', text }] });
            setSheet('');
          }}
        />
      </Sheet>
    </Shell>
  );
}
