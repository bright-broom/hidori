'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Actions,
  Button,
  Choices,
  DayButton,
  Field,
  Sheet,
  Tap,
  TextInput,
  WeekdayButton,
} from '@/components/ui';
import { useI18n } from '@/i18n/context';
import { newId } from '@/lib/crypto';
import { compareSlots } from '@/lib/domain/plan';
import { addMonths, isPast, monthDays, today } from '@/lib/domain/time';
import { LIMITS, type Slot } from '@/lib/domain/types';
import { DateTile } from './slots';

const TIMES = ['', '13:00', '18:00', '19:00'];

export function DatePicker({
  slots,
  times,
  original,
  onSlots,
  onTimes,
  onOther,
}: {
  slots: readonly Slot[];
  /** 日を押したときに付ける時刻 */
  times: readonly string[];
  /** 直す前の候補。足した日・消した日を見せるために使う */
  original?: readonly Slot[];
  onSlots: (slots: Slot[]) => void;
  onTimes: (times: string[]) => void;
  onOther?: () => void;
}) {
  const { messages: m, t, month: monthName, weekdays, fullDay, from, slot: slotName } = useI18n();
  const now = today();
  const [month, setMonth] = useState(() => {
    const first = slots.find(({ date }) => date >= now)?.date ?? now;
    return first.slice(0, 7);
  });
  const [editing, setEditing] = useState<Slot | null>(null);
  const { blanks, days } = monthDays(month, 0);
  const picked = new Set(slots.map(({ date }) => date));

  /** 選んだ時刻がどれも過ぎている日は、候補にできない */
  const past = (date: string) => times.every((time) => isPast(date, time));

  const change = (next: Slot[]) => onSlots(next.toSorted(compareSlots).slice(0, LIMITS.slots));
  const slotsFor = (date: string): Slot[] =>
    // 直している途中で消した日を選び直したら、前の回答が残るように同じ番号へ戻す
    original?.some((slot) => slot.date === date)
      ? original.filter((slot) => slot.date === date)
      : times
          .filter((time) => !isPast(date, time))
          .map((time) => ({ id: newId(), date, time, text: '' }));
  function toggle(dates: readonly string[]) {
    const all = dates.every((date) => picked.has(date));
    change(
      all
        ? slots.filter(({ date }) => !dates.includes(date))
        : [...slots, ...dates.filter((date) => !picked.has(date)).flatMap(slotsFor)],
    );
  }
  const removed = original?.filter(({ id }) => !slots.some((slot) => slot.id === id)) ?? [];
  const added = new Set(
    original ? slots.filter(({ id }) => !original.some((slot) => slot.id === id)) : [],
  );
  const options = [...new Set([...TIMES, ...times])].toSorted();
  return (
    <div className="flex flex-col gap-g2">
      <Choices
        label={m.create.slotTime}
        options={[
          ...options.map((value) => ({ value, label: value || m.common.allDay })),
          ...(onOther ? [{ value: '+', label: m.create.otherTime }] : []),
        ]}
        selected={times}
        onSelect={(time) => {
          if (time === '+') onOther?.();
          else if (!times.includes(time)) onTimes([...times, time]);
          else if (times.length > 1) onTimes(times.filter((item) => item !== time));
        }}
      />
      <div className="flex items-center justify-between">
        <strong className="text-head font-extrabold" aria-live="polite">
          {monthName(month)}
        </strong>
        <span className="-me-2.5 flex">
          <Button
            variant="quiet"
            size="icon"
            className="text-main disabled:opacity-30"
            aria-label={m.create.previousMonth}
            disabled={month <= now.slice(0, 7)}
            onClick={() => setMonth(addMonths(month, -1))}
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </Button>
          <Button
            variant="quiet"
            size="icon"
            className="text-main"
            aria-label={m.create.nextMonth}
            onClick={() => setMonth(addMonths(month, 1))}
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </Button>
        </span>
      </div>
      <div className="-mx-3 grid grid-cols-7 min-[360px]:-mx-1 gap-y-0.5">
        {weekdays.map((weekday, index) => (
          <WeekdayButton
            key={weekday}
            label={t(m.create.allOfWeekday, { weekday })}
            onClick={() => {
              const dates = days.filter((date, day) => (blanks + day) % 7 === index && !past(date));
              if (dates.length) toggle(dates);
            }}
          >
            {weekday}
          </WeekdayButton>
        ))}
        {Array.from({ length: blanks }, (_, index) => (
          <span key={index} />
        ))}
        {days.map((date) => (
          <DayButton
            key={date}
            selected={picked.has(date)}
            label={fullDay(date)}
            disabled={past(date) && !picked.has(date)}
            onClick={() => toggle([date])}
          >
            {Number(date.slice(8))}
          </DayButton>
        ))}
      </div>
      {!slots.length && !removed.length && (
        <p className="text-note text-muted">{m.create.noSlots}</p>
      )}
      <ul className="flex flex-wrap gap-g2">
        {[...slots, ...removed].toSorted(compareSlots).map((slot) => {
          const gone = removed.includes(slot);
          return (
            <li key={slot.id} className="flex flex-col items-center">
              <Tap
                aria-label={
                  gone ? slotName(slot) : t(m.create.changeSlot, { slot: slotName(slot) })
                }
                onClick={() => (gone ? change([...slots, slot]) : setEditing(slot))}
              >
                <DateTile
                  slot={slot}
                  tone={gone ? 'removed' : added.has(slot) ? 'accent' : 'soft'}
                />
              </Tap>
              {slot.date && new Set(slots.map(({ time }) => time)).size > 1 && (
                <span className="text-note text-muted">{slot.time || from('')}</span>
              )}
            </li>
          );
        })}
      </ul>
      {slots.length >= LIMITS.slots && (
        <p className="text-note font-bold">{t(m.create.tooMany, { max: LIMITS.slots })}</p>
      )}
      <Sheet
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing ? (editing.date ? fullDay(editing.date) : editing.text) : ''}
      >
        {editing?.date && (
          <Field id="slot-time" label={m.create.slotTime} hint={m.create.slotTimeHint}>
            <TextInput
              id="slot-time"
              type="time"
              value={editing.time}
              onChange={({ target }) => setEditing({ ...editing, time: target.value })}
            />
          </Field>
        )}
        <Actions>
          <Button
            variant="outline"
            onClick={() => {
              change(slots.filter(({ id }) => id !== editing?.id));
              setEditing(null);
            }}
          >
            {m.common.remove}
          </Button>
          {editing?.date && (
            <Button
              onClick={() => {
                change(slots.map((slot) => (slot.id === editing.id ? editing : slot)));
                setEditing(null);
              }}
            >
              {m.common.save}
            </Button>
          )}
        </Actions>
      </Sheet>
    </div>
  );
}
