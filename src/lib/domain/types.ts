/** 日付で選ぶ候補か、文字だけの候補。time が空なら終日 */
export type Slot = {
  readonly id: string;
  readonly date: string;
  readonly time: string;
  /** 終わりの時刻。なければ、日程の所要時間を使う */
  readonly end?: string;
  readonly text: string;
};
/** 2: 行ける / 1: たぶん / 0: 行けない */
export type Mark = 0 | 1 | 2;
export type Marks = Readonly<Record<string, Mark>>;
export type Plan = {
  readonly title: string;
  readonly memo: string;
  /** 回答期限の日（YYYY-MM-DD）。空なら期限なし */
  readonly deadline: string;
  readonly minutes: number;
  /** 時刻がどこの時間か */
  readonly zone: string;
  readonly slots: readonly Slot[];
  readonly decided: string;
  /** decided のほかに決めた候補。前の版のアプリは読まずに、decided だけを見せる */
  readonly also?: readonly string[];
  /** 答えてもらう予定の人数。0か、なければ決めていない */
  readonly expected?: number;
};
export type AnswerInput = {
  readonly name: string;
  readonly comment: string;
  /** コメントを参加者にも見せる。印のない前からの回答は、幹事だけに見せる */
  readonly open?: boolean;
  readonly marks: Marks;
};
export type Answer = AnswerInput & { readonly id: string };

export const LIMITS = {
  title: 60,
  memo: 500,
  slotText: 30,
  name: 20,
  comment: 200,
  slots: 60,
  people: 300,
};
