import { joinTime, usualDeadline } from './domain/time';
import type { AnswerInput, Plan, Slot } from './domain/types';
import { mirror, setNotice } from './platform';

/*
 * この端末に残すもの：開いた日程、書き換えるための鍵、入力途中の内容。
 * 保存できないブラウザでも、開いている間は使えるようにする。
 */
export type SavedEvent = {
  readonly id: string;
  readonly key: string;
  readonly admin?: string;
  readonly answer?: { readonly id: string; readonly token: string };
  readonly title: string;
  readonly deadline: string;
  readonly decided?: Slot;
  /** いちばん遅い候補の日。分からなければ空 */
  readonly until?: string;
  readonly count: number;
  readonly expected?: number;
  readonly seenAt: number;
};
export type Draft = {
  readonly title: string;
  readonly memo: string;
  readonly deadline: string;
  /** 期限を自分で決めた。決めていなければ、候補に合わせて動かす */
  readonly ownDeadline?: boolean;
  readonly minutes: number;
  readonly expected?: number;
  readonly hidden?: boolean;
  readonly slots: readonly Slot[];
  readonly times: readonly string[];
};
const PREFIX = 'hidori:';
const memory = new Map<string, string>();

function read<T>(name: string): T | null {
  let text = memory.get(name) ?? null;
  try {
    text = window.localStorage.getItem(PREFIX + name) ?? text;
  } catch {
    /* 端末に残せないときは、開いている間の記録を使う */
  }
  try {
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
}
function write(name: string, value: unknown): void {
  const text = JSON.stringify(value);
  memory.set(name, text);
  mirror(PREFIX + name, text);
  try {
    window.localStorage.setItem(PREFIX + name, text);
  } catch {
    /* 同上 */
  }
}
function remove(name: string): void {
  memory.delete(name);
  mirror(PREFIX + name, null);
  try {
    window.localStorage.removeItem(PREFIX + name);
  } catch {
    /* 同上 */
  }
}

export const savedEvent = (id: string) => read<SavedEvent>(`event:${id}`);
export function saveEvent(id: string, patch: Partial<SavedEvent> & { key: string }): SavedEvent {
  const next: SavedEvent = {
    title: '',
    deadline: '',
    count: 0,
    ...savedEvent(id),
    ...patch,
    id,
    seenAt: Date.now(),
  };
  write(`event:${id}`, next);
  return next;
}
export function forgetEvent(id: string): void {
  void setNotice(id, null);
  remove(`event:${id}`);
  remove(`answer:${id}`);
}
/** この端末に残した項目の名前 */
function names(): string[] {
  const all = new Set(memory.keys());
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const name = window.localStorage.key(index);
      if (name?.startsWith(PREFIX)) all.add(name.slice(PREFIX.length));
    }
  } catch {
    /* 同上 */
  }
  return [...all];
}
export const savedEvents = (): SavedEvent[] =>
  names()
    .filter((name) => name.startsWith('event:'))
    .flatMap((name) => savedEvent(name.slice(6)) ?? [])
    .sort((a, b) => b.seenAt - a.seenAt);
/** 日程・入力途中の内容・名前を消す。選んだ言語と、評価を頼んだ日と、keep の日程は残す */
export function clearDevice(keep: ReadonlySet<string>): void {
  for (const name of names())
    if (
      name !== 'language' &&
      name !== 'asked' &&
      !(name.startsWith('event:') && keep.has(name.slice(6)))
    )
      remove(name);
}
/** このブラウザで使ったことがあるか。記録を読めないときは、あるとみなす */
export function hasRecord(): boolean {
  try {
    void window.localStorage.length;
  } catch {
    return true;
  }
  return names().some((name) => name !== 'language');
}
/** 日程のほかにも、消すものが残っているか */
export const hasInput = (): boolean =>
  names().some((name) => /^(?:draft|name|answer:.*)$/.test(name));

/** 決まった日か、最後の候補の日が過ぎた日程 */
export function isOver({ decided, until }: SavedEvent, now: string): boolean {
  const last = decided ? decided.date : until;
  return !!last && last < now;
}
/** 前の日程の名前・時刻・長さ・人数・メモを引き継いだ下書き。日にちと、人の回答は引き継がない */
export function repeatDraft(plan: Plan, now: string, hidden = false): Draft {
  const { title, memo, minutes, expected, slots, deadline } = plan;
  const times = [...new Set(slots.filter(({ date }) => date).map(joinTime))].toSorted();
  return {
    title,
    memo,
    minutes,
    expected,
    hidden,
    slots: [],
    times: times.length ? times : ['19:00'],
    // 「期限なし」にしていたら、次も付けない
    ownDeadline: !deadline,
    deadline: deadline && usualDeadline([], now),
  };
}

export const loadDraft = () => read<Draft>('draft');
export const saveDraft = (draft: Draft) => write('draft', draft);
export const clearDraft = () => remove('draft');
export const loadAnswerDraft = (id: string) => read<AnswerInput>(`answer:${id}`);
export const saveAnswerDraft = (id: string, input: AnswerInput) => write(`answer:${id}`, input);
export const clearAnswerDraft = (id: string) => remove(`answer:${id}`);
/** 締め切りの前日に知らせる。すべての日程に効く */
export const wantsNotice = () => read<boolean>('notice') ?? false;
export const saveNotice = (wanted: boolean) => write('notice', wanted);
export const lastName = () => read<string>('name') ?? '';
export const saveName = (name: string) => write('name', name);
