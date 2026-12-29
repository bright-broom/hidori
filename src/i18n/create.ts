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
  const from = (time: string) =>
    time ? t(messages.common.from, { time }) : messages.common.allDay;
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
    slot: ({ date, time, text }: Slot) => (date ? `${fullDay(date)} ${from(time)}` : text),
    /** 日曜（0）から土曜（6）までの曜日 */
    weekdays: Array.from({ length: 7 }, (_, index) => weekday(`2027-01-0${index + 3}`)),
    names: (items: readonly { name: string }[]) =>
      items.map(({ name }) => name).join(messages.common.separator),
  };
}
export type I18n = ReturnType<typeof createI18n>;
