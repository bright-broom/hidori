import type { I18n } from '@/i18n/create';
import { daysUntil } from '@/lib/domain/time';
import type { Plan } from '@/lib/domain/types';

/** 参加者に送る案内文。リンクは含まない */
export const invitationText = (
  { messages: m, t, fullDay }: Pick<I18n, 'messages' | 't' | 'fullDay'>,
  { title, deadline }: Pick<Plan, 'title' | 'deadline'>,
): string =>
  [
    t(m.send.text, { title }),
    ...(deadline ? [t(m.send.textUntil, { day: fullDay(deadline) })] : []),
  ].join('\n');

/** まだ答えていない人に送る文。リンクは含まない */
export function reminderText(
  { messages: m, t, fullDay }: Pick<I18n, 'messages' | 't' | 'fullDay'>,
  { title, deadline, expected = 0 }: Pick<Plan, 'title' | 'deadline' | 'expected'>,
  answered: number,
  now: string,
): string {
  const days = deadline ? daysUntil(deadline, now) : -1;
  const due =
    days > 1
      ? t(m.remind.textDays, { title, day: fullDay(deadline), count: days })
      : days === 1
        ? t(m.remind.textTomorrow, { title })
        : days === 0
          ? t(m.remind.textToday, { title })
          : t(m.remind.textOpen, { title });
  const left = expected - answered;
  return [due, ...(left > 0 ? [t(m.remind.textLeft, { count: left })] : []), m.remind.textAsk].join(
    '\n',
  );
}
