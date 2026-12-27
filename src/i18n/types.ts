import type { Plural } from './format';
import type { ja } from './messages/ja';

/** 原本と同じ項目を、すべて持つことを求める。1つでも欠けると型の検査で止まる */
type Translated<T> = {
  readonly [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends { readonly other: string }
      ? Plural
      : Translated<T[K]>;
};
export type Messages = Translated<typeof ja>;
