import { createI18n } from './create';
import type { Locale } from './locales';
import { en } from './messages/en';
import { ja } from './messages/ja';
import type { Messages } from './types';

const all: Record<Locale, Messages> = { ja, en };
/** サーバー側（書き出し時）で使い、画面には必要な言語の文だけを渡す */
export const loadMessages = (locale: Locale): Messages => all[locale];
export const loadI18n = (locale: Locale) => createI18n(locale, all[locale]);
