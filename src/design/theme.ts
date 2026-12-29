import type { CSSProperties } from 'react';

/**
 * 色はここだけに書く。WARICA と同じ墨茶・淡い黄・柚子色を使う。
 * アプリの印も WARICA と同じ柚子色の地に墨茶で置き、並べたときに一組に見せる（形は mark.ts）。
 */
export const palette = {
  main: '#2C2410',
  sub: '#FFFDF6',
  accent: '#FFCE2E',
  paper: '#FFFFFE',
  canvas: '#FFF7DE',
  /** 押せる面・選ぶ枠の地 */
  soft: '#FFEBB3',
  /** 注意の面 */
  warn: '#FFE08C',
  /** 行けない人の帯・これからの段階 */
  track: '#E3D5A9',
  /** 「行けない」を選んだ面 */
  no: '#CFBF8D',
  line: '#A89F87',
  muted: '#544C39',
  /** 日曜と祝日 */
  sunday: '#A8281E',
  /** 土曜 */
  saturday: '#1F4E8C',
} as const;

/** 人を見分ける8色。名前か頭文字を必ず添える */
const personColors = [
  '#FFC4AD',
  '#B5E2C4',
  '#BCD6FF',
  '#F9BFD8',
  '#DDE08A',
  '#DDD3BF',
  '#A5E0E3',
  '#F1CB9B',
] as const;
export const personColor = (index: number) =>
  `var(--person-${(Math.max(0, index) % personColors.length) + 1})`;

export const themeVariables = {
  ...Object.fromEntries(Object.entries(palette).map(([name, color]) => [`--c-${name}`, color])),
  ...Object.fromEntries(personColors.map((color, index) => [`--person-${index + 1}`, color])),
} as CSSProperties;
