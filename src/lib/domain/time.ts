import type { Plan, Slot } from './types';

const pad = (value: number) => String(value).padStart(2, '0');
/** 「19:00」か「19:00-21:00」。日を押したときに付ける時刻を、この形で持つ */
export const joinTime = ({ time, end }: Pick<Slot, 'time' | 'end'>): string =>
  time && end ? `${time}-${end}` : time;
export function splitTime(value: string): { time: string; end: string } {
  const [time = '', end = ''] = value.split('-');
  return { time, end };
}
export const deviceZone = () => new Intl.DateTimeFormat().resolvedOptions().timeZone;

/** 時計の表示（zone の時間）を、世界で1つの時点に直す。夏時間の切り替わりも zone に従う */
export function instant(date: string, time: string, zone: string): number {
  const wanted = Date.parse(`${date}T${time || '00:00'}:00Z`);
  const shown = (at: number) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
        .formatToParts(at)
        .map(({ type, value }) => [type, value]),
    );
    return Date.parse(
      `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:00Z`,
    );
  };
  const first = wanted - (shown(wanted) - wanted);
  return first - (shown(first) - wanted);
}

const dateIn = (at: number, zone: string): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(at);
export const today = (zone = deviceZone()): string => dateIn(Date.now(), zone);

/** もう過ぎた候補か。終日は、その日が終わるまで選べる */
export function isPast(date: string, time: string, zone = deviceZone(), at = Date.now()): boolean {
  const now = dateIn(at, zone);
  return date === now && time ? instant(date, time, zone) <= at : date < now;
}

export function addDays(date: string, days: number): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}
/** いちばん早い候補の日。日付のない候補だけなら空 */
export const firstDate = (slots: readonly Slot[]): string =>
  slots
    .map(({ date }) => date)
    .filter(Boolean)
    .toSorted()[0] ?? '';
/** いちばん遅い候補の日。日付のない候補があれば、終わりが分からないので空 */
export const lastDate = (slots: readonly Slot[]): string =>
  slots.every(({ date }) => date)
    ? (slots
        .map(({ date }) => date)
        .toSorted()
        .at(-1) ?? '')
    : '';
/** 自分で決めていないときの回答期限。1週間後か、最初の候補の前の日の、早いほう */
export function usualDeadline(slots: readonly Slot[], now: string): string {
  const week = addDays(now, 7);
  const first = firstDate(slots);
  if (!first || first > week) return week;
  return first > now ? addDays(first, -1) : now;
}
/** now から date まで何日あるか。過ぎていれば負 */
export const daysUntil = (date: string, now: string): number =>
  Math.round((Date.parse(date) - Date.parse(now)) / 86_400_000);
/**
 * 幹事に締め切りを知らせる時点。前日の19時か、もう過ぎていれば当日の昼。どちらも過ぎていれば null
 * 期限の日付は、この端末の日付として読む
 */
export function noticeAt(deadline: string, now: Date): { at: Date; tomorrow: boolean } | null {
  if (!deadline) return null;
  const before = new Date(`${addDays(deadline, -1)}T19:00:00`);
  if (before > now) return { at: before, tomorrow: true };
  const noon = new Date(`${deadline}T12:00:00`);
  return noon > now ? { at: noon, tomorrow: false } : null;
}
/** 期限の日が終わる時点 */
export const deadlineAt = (plan: Pick<Plan, 'deadline' | 'zone'>): number | null =>
  plan.deadline ? instant(addDays(plan.deadline, 1), '', plan.zone) : null;

/** 終わりの時刻（19:00 から 120分 → 21:00） */
export function endTime(time: string, minutes: number): string {
  const [hour, minute] = time.split(':').map(Number);
  const total = (hour * 60 + minute + minutes) % 1440;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** 候補の長さ（分）。終わりが始まりより前なら、次の日まで続くとみなす */
function lengthOf(plan: Pick<Plan, 'minutes'>, { time, end }: Slot): number {
  if (!end) return plan.minutes;
  const [from, to] = [time, end].map((value) => {
    const [hour, minute] = value.split(':').map(Number);
    return hour * 60 + minute;
  });
  return (to - from + 1440) % 1440;
}

/** その月の日付。先頭に、週の始まりに合わせた空きの数を付ける */
export function monthDays(month: string, weekStart: number): { blanks: number; days: string[] } {
  const [year, index] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, index - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, index, 0)).getUTCDate();
  return {
    blanks: (first - weekStart + 7) % 7,
    days: Array.from({ length: count }, (_, day) => `${month}-${pad(day + 1)}`),
  };
}
/**
 * カレンダーに並べる日。月末は選べる日が少ないので、今週から4週間を続けて出す
 */
export function shownDays(month: string, now: string): { blanks: number; days: string[] } {
  const whole = monthDays(month, 0);
  if (!now.startsWith(month) || whole.days.length - Number(now.slice(8)) >= 10) return whole;
  const start = addDays(now, -new Date(`${now}T00:00:00Z`).getUTCDay());
  return { blanks: 0, days: Array.from({ length: 28 }, (_, index) => addDays(start, index)) };
}
export function addMonths(month: string, count: number): string {
  const [year, index] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index - 1 + count, 1)).toISOString().slice(0, 7);
}

const stamp = (at: number) => `${new Date(at).toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
function range(plan: Plan, slot: Slot): { allDay: boolean; start: string; end: string } {
  if (!slot.time) {
    const compact = (date: string) => date.replaceAll('-', '');
    return { allDay: true, start: compact(slot.date), end: compact(addDays(slot.date, 1)) };
  }
  const start = instant(slot.date, slot.time, plan.zone);
  return { allDay: false, start: stamp(start), end: stamp(start + lengthOf(plan, slot) * 60_000) };
}
export function googleCalendarUrl(plan: Plan, slot: Slot): string {
  const { start, end } = range(plan, slot);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams([
    ['action', 'TEMPLATE'],
    ['text', plan.title],
    ['dates', `${start}/${end}`],
    ['details', plan.memo],
  ])}`;
}
/** アプリから端末のカレンダーに渡す予定。start がないときは終日 */
export type CalendarEvent = {
  readonly title: string;
  readonly notes: string;
  readonly date: string;
  readonly start?: number;
  readonly end?: number;
};
export function calendarEvent(plan: Plan, slot: Slot): CalendarEvent {
  const event = { title: plan.title, notes: plan.memo, date: slot.date };
  if (!slot.time) return event;
  const start = instant(slot.date, slot.time, plan.zone);
  return { ...event, start, end: start + lengthOf(plan, slot) * 60_000 };
}
/** iPhone や Outlook が開ける予定のファイル */
export function calendarFile(plan: Plan, slot: Slot, id: string): string {
  const { allDay, start, end } = range(plan, slot);
  const type = allDay ? ';VALUE=DATE' : '';
  const escape = (value: string) =>
    value.replace(/[\\;,]/g, (char) => `\\${char}`).replace(/\r?\n/g, '\\n');
  // 1行は75バイトまでと決まっているので、長い行は折り返す
  const fold = (line: string) => {
    const lines = [''];
    let size = 0;
    for (const char of line) {
      const bytes = new TextEncoder().encode(char).length;
      if (size + bytes > 73) {
        lines.push('');
        size = 0;
      }
      lines[lines.length - 1] += char;
      size += bytes;
    }
    return lines.join('\r\n ');
  };
  return `${[
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//hidori//EN',
    'BEGIN:VEVENT',
    `UID:${id}@hidori`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART${type}:${start}`,
    `DTEND${type}:${end}`,
    `SUMMARY:${escape(plan.title)}`,
    `DESCRIPTION:${escape(plan.memo)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .map(fold)
    .join('\r\n')}\r\n`;
}
