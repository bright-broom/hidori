import type { AnswerInput, Slot } from './domain/types';
import { mirror } from './platform';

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
  readonly count: number;
  readonly seenAt: number;
};
export type Draft = {
  readonly title: string;
  readonly memo: string;
  readonly deadline: string;
  readonly minutes: number;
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
  remove(`event:${id}`);
  remove(`answer:${id}`);
}
export function savedEvents(): SavedEvent[] {
  const ids = new Set<string>();
  const collect = (name: string | null) => {
    if (name?.startsWith('event:')) ids.add(name.slice(6));
  };
  for (const name of memory.keys()) collect(name);
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const name = window.localStorage.key(index);
      if (name?.startsWith(PREFIX)) collect(name.slice(PREFIX.length));
    }
  } catch {
    /* 同上 */
  }
  return [...ids].flatMap((id) => savedEvent(id) ?? []).sort((a, b) => b.seenAt - a.seenAt);
}

export const loadDraft = () => read<Draft>('draft');
export const saveDraft = (draft: Draft) => write('draft', draft);
export const clearDraft = () => remove('draft');
export const loadAnswerDraft = (id: string) => read<AnswerInput>(`answer:${id}`);
export const saveAnswerDraft = (id: string, input: AnswerInput) => write(`answer:${id}`, input);
export const clearAnswerDraft = (id: string) => remove(`answer:${id}`);
export const lastName = () => read<string>('name') ?? '';
export const saveName = (name: string) => write('name', name);
