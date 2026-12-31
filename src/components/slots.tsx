'use client';
import { useI18n } from '@/i18n/context';
import { deviceZone, instant, joinTime } from '@/lib/domain/time';
import type { Plan, Slot } from '@/lib/domain/types';
import { cn } from '@/lib/utils';

/** 曜日と日付をまとめた印。色の面は、いちばんの日と選んだ日にだけ付ける */
export function DateTile({
  slot,
  tone = 'plain',
  start = false,
}: {
  slot: Slot;
  tone?: 'plain' | 'soft' | 'accent' | 'removed';
  start?: boolean;
}) {
  const { day, weekday, locale } = useI18n();
  return (
    <span
      className={cn(
        'flex min-h-[3.4375rem] w-[3.4375rem] shrink-0 flex-col justify-center rounded-control leading-tight',
        start ? 'items-start' : 'items-center text-center',
        tone === 'soft' && 'bg-soft',
        tone === 'accent' && 'bg-accent',
        tone === 'removed' && 'border border-dashed border-muted text-muted line-through',
      )}
    >
      {slot.date ? (
        <>
          <span className={cn('text-note leading-tight', tone === 'plain' && 'text-muted')}>
            {weekday(slot.date)}
          </span>
          <span
            className={cn(
              'font-extrabold tracking-tight whitespace-nowrap',
              locale === 'ja' ? 'text-head leading-tight' : 'text-base leading-tight',
              // 「12/28」のような長い日付が、枠の端に触れないようにする
              locale === 'ja' &&
                day(slot.date).length > 4 &&
                'text-lg leading-tight tracking-tighter',
            )}
          >
            {day(slot.date)}
          </span>
        </>
      ) : (
        <span className="line-clamp-3 text-note leading-tight font-bold wrap-anywhere">
          {slot.text}
        </span>
      )}
    </span>
  );
}
export function BigDate({ slot, size }: { slot: Slot; size: 'hero' | 'mega' }) {
  const { day, weekday, locale } = useI18n();
  if (!slot.date) return <p className="text-title font-extrabold wrap-anywhere">{slot.text}</p>;
  return (
    <p
      className={cn(
        'font-extrabold tracking-[-0.04em] whitespace-nowrap',
        size === 'hero'
          ? 'text-hero'
          : locale === 'ja'
            ? 'text-mega lg:text-[8rem]'
            : 'text-hero sm:text-mega',
      )}
    >
      {day(slot.date)}
      <span
        className={cn(
          'ms-[0.35em] font-bold tracking-normal',
          size === 'hero' ? 'text-head' : 'text-title',
        )}
      >
        {weekday(slot.date)}
      </span>
    </p>
  );
}
/** どの候補も同じ時刻なら、その時刻（joinTime の形）。見出しに1度だけ出すために使う */
export function commonTime(slots: readonly Slot[]): string | null {
  const [first] = slots;
  const time = first && joinTime(first);
  return first && slots.every((slot) => slot.date && joinTime(slot) === time) ? time : null;
}
export function useTimes(plan: Plan) {
  const i18n = useI18n();
  const { messages: m, t, from, locale } = i18n;
  const shared = commonTime(plan.slots);
  const zone = deviceZone();
  const elsewhere = plan.slots.some(
    ({ date, time }) =>
      date && time && instant(date, time, plan.zone) !== instant(date, time, zone),
  );
  return {
    /** 「すべて19:00から」。時刻がばらばらなら空 */
    heading: shared === null ? '' : t(m.common.every, { time: from(shared) }),
    /** 候補ごとに出す時刻。見出しで済むときは空 */
    of: (slot: Slot) => (shared === null && slot.date ? from(joinTime(slot)) : ''),
    /** 1つの候補だけを見せるときの時刻 */
    single: (slot: Slot) => from(joinTime(slot)),
    zoneNote: elsewhere ? t(m.common.zoneNote, { zone: plan.zone.replaceAll('_', ' ') }) : '',
    /** 見ている人の時間帯での日時 */
    local: (slot: Slot) =>
      elsewhere && slot.date && slot.time
        ? t(m.common.localTime, {
            time: new Intl.DateTimeFormat(locale, {
              month: 'numeric',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              hourCycle: 'h23',
            }).format(instant(slot.date, slot.time, plan.zone)),
          })
        : '',
  };
}
