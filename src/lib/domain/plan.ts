import { LIMITS, type Answer, type AnswerInput, type Mark, type Plan, type Slot } from './types';

/*
 * リンクを知っている人なら誰でも、形の壊れたデータを暗号化して送れる。
 * 復号した内容もそのまま信じず、ここで形を確かめてから画面に渡す。
 */
const text = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.slice(0, max) : '';
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
const isDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};
const isTime = (value: unknown): value is string =>
  typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const isZone = (value: unknown): value is string => {
  try {
    return typeof value === 'string' && !!new Intl.DateTimeFormat('en', { timeZone: value });
  } catch {
    return false;
  }
};

export function readPlan(value: unknown): Plan {
  const input = record(value);
  const seen = new Set<string>();
  const slots = (Array.isArray(input.slots) ? input.slots : [])
    .slice(0, LIMITS.slots)
    .flatMap((item): Slot[] => {
      const slot = record(item);
      const id = text(slot.id, 32);
      const date = isDate(slot.date) ? slot.date : '';
      const label = date ? '' : text(slot.text, LIMITS.slotText);
      if (!id || seen.has(id) || (!date && !label)) return [];
      seen.add(id);
      return [{ id, date, time: date && isTime(slot.time) ? slot.time : '', text: label }];
    });
  const title = text(input.title, LIMITS.title);
  if (!title || !slots.length) throw new Error('Broken plan');
  const minutes = Number(input.minutes);
  const decided = text(input.decided, 32);
  const expected = Number(input.expected);
  return {
    title,
    memo: text(input.memo, LIMITS.memo),
    deadline: isDate(input.deadline) ? input.deadline : '',
    minutes: Number.isInteger(minutes) && minutes >= 15 && minutes <= 1440 ? minutes : 120,
    zone: isZone(input.zone) ? input.zone : 'Asia/Tokyo',
    slots,
    decided: seen.has(decided) ? decided : '',
    expected:
      Number.isInteger(expected) && expected > 0 && expected <= LIMITS.people ? expected : 0,
  };
}

export function readAnswer(id: string, value: unknown): Answer | null {
  const input = record(value);
  const name = text(input.name, LIMITS.name).trim();
  if (!name) return null;
  const marks: Record<string, Mark> = {};
  for (const [slot, mark] of Object.entries(record(input.marks)))
    if (mark === 0 || mark === 1 || mark === 2) marks[slot] = mark;
  return {
    id,
    name,
    comment: text(input.comment, LIMITS.comment),
    open: input.open === true,
    marks,
  };
}

export const compareSlots = (a: Slot, b: Slot): number =>
  (a.date || '9999').localeCompare(b.date || '9999') || a.time.localeCompare(b.time);

/** まだ答えていない候補の数。候補を足したあとの回答にも残る */
export const unanswered = (plan: Plan, answer: Pick<AnswerInput, 'marks'>): number =>
  plan.slots.filter(({ id }) => answer.marks[id] === undefined).length;

export type Tally = {
  readonly slot: Slot;
  readonly yes: readonly Answer[];
  readonly maybe: readonly Answer[];
  readonly no: readonly Answer[];
  readonly pending: readonly Answer[];
  /** 外せないのに行けない人 */
  readonly missing: readonly Answer[];
};
/** 集まれる順。外せない人が来られる日を先に、次に行ける人の多い日を並べる */
export function tally(plan: Plan, answers: readonly Answer[], must: ReadonlySet<string>): Tally[] {
  return plan.slots
    .map((slot) => {
      const having = (mark?: Mark) => answers.filter(({ marks }) => marks[slot.id] === mark);
      const no = having(0);
      return {
        slot,
        yes: having(2),
        maybe: having(1),
        no,
        pending: having(undefined),
        missing: no.filter(({ id }) => must.has(id)),
      };
    })
    .sort(
      (a, b) =>
        a.missing.length - b.missing.length ||
        b.yes.length * 2 + b.maybe.length - (a.yes.length * 2 + a.maybe.length) ||
        b.yes.length - a.yes.length ||
        compareSlots(a.slot, b.slot),
    );
}
/** 先頭と同じ条件の候補の数。2以上なら同点 */
export const ties = (rows: readonly Tally[]): number =>
  rows.filter(
    ({ yes, maybe, missing }) =>
      yes.length === rows[0].yes.length &&
      maybe.length === rows[0].maybe.length &&
      missing.length === rows[0].missing.length,
  ).length;
