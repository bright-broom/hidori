'use client';
import { useRef, useState, type PointerEvent } from 'react';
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
  type DayTone,
} from '@/components/ui';
import { useI18n } from '@/i18n/context';
import { newId } from '@/lib/crypto';
import { isHoliday } from '@/lib/domain/holidays';
import { compareSlots } from '@/lib/domain/plan';
import { addMonths, isPast, joinTime, shownDays, splitTime, today } from '@/lib/domain/time';
import { LIMITS, type Slot } from '@/lib/domain/types';
import { TimeRange } from './options';
import { DateTile } from './slots';

const TIMES = ['', '13:00', '18:00', '19:00'];
const DAY_AND_NIGHT = ['13:00', '19:00'];

export function DatePicker({
  slots,
  times,
  original,
  onSlots,
  onTimes,
  onOther,
}: {
  slots: readonly Slot[];
  /** 日を押したときに付ける時刻（joinTime の形） */
  times: readonly string[];
  /** 直す前の候補。足した日・消した日を見せるために使う */
  original?: readonly Slot[];
  onSlots: (slots: Slot[]) => void;
  onTimes: (times: string[]) => void;
  onOther?: () => void;
}) {
  const {
    locale,
    messages: m,
    t,
    month: fullMonth,
    monthName,
    weekdays,
    day: shortDay,
    fullDay,
    from,
    slot: slotName,
  } = useI18n();
  const now = today();
  const [month, setMonth] = useState(() => {
    const first = slots.find(({ date }) => date >= now)?.date ?? now;
    return first.slice(0, 7);
  });
  // 開いたときから選ばれている日は動かさず、押したときだけ応える
  const [lively, setLively] = useState(false);
  const [editing, setEditing] = useState<Slot | null>(null);
  const { blanks, days } = shownDays(month, now);
  const lastMonth = days[days.length - 1].slice(0, 7);
  // 土日と祝日の色分けは日本の習慣なので、日本語のときだけ付ける
  const japanese = locale === 'ja';
  const holiday = (date: string) => japanese && isHoliday(date);
  const weekdayTone = (index: number): DayTone =>
    !japanese ? '' : index === 0 ? 'sunday' : index === 6 ? 'saturday' : '';
  const picked = new Set(slots.map(({ date }) => date));

  /** 選んだ時刻がどれも過ぎている日は、候補にできない */
  const past = (date: string) => times.every((value) => isPast(date, splitTime(value).time));

  const change = (next: Slot[]) => {
    setLively(true);
    onSlots(next.toSorted(compareSlots).slice(0, LIMITS.slots));
  };
  function slotsFor(date: string): Slot[] {
    // 直している途中で消した日を選び直したら、前の回答が残るように同じ番号へ戻す
    const before = (original ?? []).filter(
      (slot) => slot.date === date && !slots.some(({ id }) => id === slot.id),
    );
    if (before.length) return before;
    return times
      .map(splitTime)
      .filter(({ time }) => !isPast(date, time))
      .map(({ time, end }) => ({ id: newId(), date, time, ...(end && { end }), text: '' }));
  }
  function toggle(dates: readonly string[]) {
    const all = dates.every((date) => picked.has(date));
    change(
      all
        ? slots.filter(({ date }) => !dates.includes(date))
        : [...slots, ...dates.filter((date) => !picked.has(date)).flatMap(slotsFor)],
    );
  }
  /** 指でなぞっているあいだの状態。始めた日が候補なら消し、違えば足す */
  const drag = useRef<{
    from: string;
    x: number;
    y: number;
    /** 横に動き始めたか。縦なら画面を送っているので、日は選ばない */
    sliding: boolean;
    add: boolean;
    base: readonly Slot[];
    dates: Set<string>;
  } | null>(null);
  const dragged = useRef(false);
  const dateAt = (x: number, y: number) =>
    document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-date]:not(:disabled)')?.dataset
      .date;
  function startDrag({ clientX: x, clientY: y, button, pointerType }: PointerEvent) {
    dragged.current = false;
    const from = button ? undefined : dateAt(x, y);
    drag.current = from
      ? {
          from,
          x,
          y,
          sliding: pointerType === 'mouse',
          add: !picked.has(from),
          base: slots,
          dates: new Set([from]),
        }
      : null;
  }
  function moveDrag({ clientX, clientY }: PointerEvent) {
    const now = drag.current;
    if (!now) return;
    if (!now.sliding) {
      const [across, down] = [Math.abs(clientX - now.x), Math.abs(clientY - now.y)];
      if (Math.max(across, down) < 6) return;
      if (down >= across) {
        drag.current = null;
        return;
      }
      now.sliding = true;
    }
    const { size } = now.dates;
    // 速く動かしても、間の日を飛ばさない
    const steps = Math.ceil(Math.hypot(clientX - now.x, clientY - now.y) / 12);
    for (let step = 1; step <= steps; step++) {
      const date = dateAt(
        now.x + ((clientX - now.x) * step) / steps,
        now.y + ((clientY - now.y) * step) / steps,
      );
      if (date) now.dates.add(date);
    }
    now.x = clientX;
    now.y = clientY;
    if (now.dates.size === size) return;
    dragged.current = true;
    const had = new Set(now.base.map(({ date }) => date));
    change(
      now.add
        ? [...now.base, ...[...now.dates].filter((date) => !had.has(date)).flatMap(slotsFor)]
        : now.base.filter(({ date }) => !now.dates.has(date)),
    );
  }
  const endDrag = () => {
    drag.current = null;
  };
  const removed = original?.filter(({ id }) => !slots.some((slot) => slot.id === id)) ?? [];
  // 足した候補と、日時を変えた候補
  const added = new Set(
    original
      ? slots.filter(
          (slot) => !original.some((item) => item.id === slot.id && !compareSlots(item, slot)),
        )
      : [],
  );
  const taken =
    !!editing && slots.some((slot) => slot.id !== editing.id && !compareSlots(slot, editing));
  const options = [...new Set([...TIMES, ...times])].toSorted();
  return (
    <div className="flex flex-col gap-g2">
      <Choices
        label={m.create.slotTime}
        options={[
          ...options.map((value) => ({
            value,
            label: value.includes('-') ? from(value) : value || m.common.allDay,
          })),
          { value: '&', label: m.create.dayAndNight },
          ...(onOther ? [{ value: '+', label: m.create.otherTime }] : []),
        ]}
        selected={times}
        onSelect={(time) => {
          if (time === '+') onOther?.();
          else if (time === '&') onTimes(DAY_AND_NIGHT);
          else if (!times.includes(time)) onTimes([...times, time]);
          else if (times.length > 1) onTimes(times.filter((item) => item !== time));
        }}
      />
      <div className="mt-g1 flex items-center justify-between">
        <strong className="text-head font-extrabold" aria-live="polite">
          {lastMonth === month
            ? fullMonth(month)
            : t(m.create.monthSpan, { from: monthName(month), to: monthName(lastMonth) })}
        </strong>
        {!slots.length && (
          <span className="ms-auto hidden text-note text-muted min-[360px]:block">
            {m.create.dragHint}
          </span>
        )}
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
      {/* 縦の動きは画面を送り、横の動きは日を続けて選ぶ */}
      <div
        data-lively={lively || undefined}
        className="group -mx-g2 grid touch-pan-y grid-cols-7 gap-y-0.5"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
      >
        {weekdays.map((weekday, index) => (
          <WeekdayButton
            key={weekday}
            label={t(m.create.allOfWeekday, { weekday })}
            tone={weekdayTone(index)}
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
        {days.map((date, index) => (
          <DayButton
            key={date}
            data-date={date}
            now={date === now}
            selected={picked.has(date)}
            label={holiday(date) ? t(m.create.holiday, { day: fullDay(date) }) : fullDay(date)}
            tone={holiday(date) ? 'sunday' : weekdayTone((blanks + index) % 7)}
            disabled={past(date) && !picked.has(date)}
            onClick={() => {
              // なぞって選んだ直後の「押した」は、二重に数えない
              if (!dragged.current) toggle([date]);
              dragged.current = false;
            }}
          >
            {/* 続けて出した翌月は、月の変わり目が分かるようにする */}
            {lastMonth !== month && date === `${lastMonth}-01`
              ? shortDay(date)
              : Number(date.slice(8))}
          </DayButton>
        ))}
      </div>
      {!slots.length && !removed.length && (
        <p className="text-note text-muted">{m.create.weekdayHint}</p>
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
              {slot.date && new Set(slots.map(joinTime)).size > 1 && (
                <span className="text-note text-muted">
                  {slot.end || !slot.time ? from(joinTime(slot)) : slot.time}
                </span>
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
        {editing?.date && original && (
          <Field id="slot-date" label={m.edit.date}>
            <TextInput
              id="slot-date"
              type="date"
              min={now}
              value={editing.date}
              onChange={({ target }) =>
                target.value && setEditing({ ...editing, date: target.value })
              }
            />
          </Field>
        )}
        {editing?.date && (
          <TimeRange
            id="slot-time"
            time={editing.time}
            end={editing.end ?? ''}
            hint={m.create.slotTimeHint}
            onTime={(time) => setEditing({ ...editing, time, end: time ? editing.end : '' })}
            onEnd={(end) => setEditing({ ...editing, end })}
          />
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
              variant="outline"
              disabled={slots.some((slot) => !compareSlots(slot, editing))}
              className="disabled:opacity-40"
              onClick={() => {
                change([...slots, { ...editing, id: newId() }]);
                setEditing(null);
              }}
            >
              {m.create.addTime}
            </Button>
          )}
          {editing?.date && (
            <Button
              disabled={taken || (editing.date < now && !slots.includes(editing))}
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
