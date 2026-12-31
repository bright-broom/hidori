import { joinTime, splitTime } from '@/lib/domain/time';
import type { Slot } from '@/lib/domain/types';
import { format, type Message, type Params } from './format';
import { localizePath, type Locale } from './locales';
import type { Messages } from './types';

/** 言語と文から、画面で使う道具を作る */
export function createI18n(locale: Locale, messages: Messages) {
  const t = (message: Message, params: Params = {}) => format(locale, message, params);
  const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(
      new Date(`${date}T00:00:00Z`),
    );
  const day = (date: string) =>
    formatDate(date, { month: locale === 'ja' ? 'numeric' : 'short', day: 'numeric' });
  const weekday = (date: string) => formatDate(date, { weekday: 'short' });
  /** 「19:00から」「19:00〜21:00」「終日」。time は joinTime の形 */
  const from = (value: string) => {
    const { time, end } = splitTime(value);
    if (!time) return messages.common.allDay;
    return end ? t(messages.common.range, { time, end }) : t(messages.common.from, { time });
  };
  const fullDay = (date: string) =>
    t(messages.common.dayLabel, { day: day(date), weekday: weekday(date) });
  return {
    locale,
    messages,
    t,
    href: (path: string) => localizePath(path, locale),
    day,
    weekday,
    fullDay,
    from,
    month: (month: string) => formatDate(`${month}-01`, { year: 'numeric', month: 'long' }),
    /** 年を付けない月の名前 */
    monthName: (month: string) => formatDate(`${month}-01`, { month: 'long' }),
    slot: (slot: Slot) => (slot.date ? `${fullDay(slot.date)} ${from(joinTime(slot))}` : slot.text),
    /** 日曜（0）から土曜（6）までの曜日 */
    weekdays: Array.from({ length: 7 }, (_, index) => weekday(`2027-01-0${index + 3}`)),
    names: (items: readonly { name: string }[]) =>
      items.map(({ name }) => name).join(messages.common.separator),
  };
}
export type I18n = ReturnType<typeof createI18n>;
