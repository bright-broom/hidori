import type { I18n } from '@/i18n/create';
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
