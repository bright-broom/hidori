import type { Schedule } from '@/lib/api';
import type { Plan } from '@/lib/domain/types';

export type View =
  'answer' | 'sent' | 'result' | 'people' | 'settings' | 'slots' | 'details' | 'decided' | 'closed';
/** 日程ページの各画面に渡すもの */
export type EventProps = {
  readonly id: string;
  readonly data: Schedule;
  /** この端末から送った回答の番号 */
  readonly mine: string;
  readonly show: (view: View, answer?: string) => void;
  /** 日程の内容を書き換えて読み込み直す。失敗したら知らせて false を返す */
  readonly change: (plan: Plan, hidden?: boolean) => Promise<boolean>;
  readonly run: (work: () => Promise<unknown>) => Promise<boolean>;
};
