import type { Locale } from './locales';

/*
 * ストアに載せる文。App Store・Google Play・Microsoft Store で使い回す（docs/STORES.md）。
 * 長さの上限：name 30字、subtitle 30字、short 80字、keywords は合わせて100字。
 */
export type StoreText = {
  readonly name: string;
  readonly subtitle: string;
  readonly short: string;
  readonly keywords: readonly string[];
  readonly description: string;
  /** 画像の見出し。result・create・answer・decided・privacy の順 */
  readonly captions: readonly [string, string, string, string, string];
};
export const storeText: Record<Locale, StoreText> = {
  ja: {
    name: 'hidori - 登録なしの日程調整',
    subtitle: 'リンクを送って、集まる日を決める',
    short:
      '候補の日を選んでリンクを送るだけ。答える人も登録いらずの日程調整アプリ。広告なし・無料。',
    keywords: [
      'スケジュール',
      '予定',
      '出欠',
      '幹事',
      '飲み会',
      '候補日',
      'カレンダー',
      'アンケート',
      '会議',
      '打ち合わせ',
      '旅行',
      '同窓会',
      '歓迎会',
      '忘年会',
      '新年会',
      'サークル',
      'イベント',
      '友達',
      'グループ',
      '投票',
    ],
    description: `候補の日を選んで、リンクを送るだけ。みんなの都合が集まり、いちばん集まれる日が分かります。

答える人は、アプリも登録もいりません。届いたリンクを開いて、○△×を押すだけです。

■ 使い方
1. カレンダーで候補の日を選ぶ
2. リンクを送る
3. 行ける人の多い順に並んだ日から決める

■ 細かいところまで
・主役や先生など「外せない人」が来られる日を上に並べる（印は幹事にしか見えません）
・決まった日を、端末のカレンダーに追加
・回答の期限を決められる
・時差があるときは、見ている人の時刻も表示
・「2月の第1週」のような、言葉の候補も使える
・あとから候補を足すと、足した日だけを聞く
・電波が切れても入力は残り、送り直しても二重にならない

■ 名前と回答は、運営者にも読めません
イベント名、候補、名前、回答、コメントは、端末で暗号化してから預けます。読むための鍵はリンクの中にだけあり、サーバーには届きません。リンクを知っている人は中身を見られるので、参加者だけに送ってください。

無料で、広告はありません。`,
    captions: [
      '集まれる日が、ひと目で分かる',
      '候補の日を選んで、送るだけ',
      '答える人も、登録はいりません',
      '決まったら、そのままカレンダーへ',
      '名前と回答は、運営者にも読めません',
    ],
  },
  en: {
    name: 'hidori: Group Date Finder',
    subtitle: 'Find a date, no sign-up',
    short: 'Pick dates, send a link, see when everyone can meet. No sign-up, no ads, free.',
    keywords: [
      'schedule',
      'poll',
      'meeting',
      'availability',
      'planner',
      'calendar',
      'plan',
      'event',
      'rsvp',
      'party',
      'dinner',
      'trip',
      'friends',
      'team',
    ],
    description: `Pick some dates and send a link. Answers come together, and you see the date that works best.

People who answer need no app and no account. They open the link and tap yes, maybe or no.

HOW IT WORKS
1. Pick dates on the calendar
2. Send the link
3. Choose from dates ranked by how many can come

THE DETAILS
• Put dates first that work for the people who must be there (only the organizer sees who they are)
• Add the chosen date to your device calendar
• Set a deadline for answers
• See times in your own time zone
• Use words as options, like “first week of February”
• Add a date later, and people are asked about just that one
• Nothing is lost if the connection drops, and sending again never answers twice

NOT EVEN WE CAN READ IT
The event name, options, names, answers and comments are encrypted on your device before they are stored. The key is only inside the link and never reaches the server. Anyone who knows the link can see the schedule, so send it only to the people you invite.

Free, with no ads.`,
    captions: [
      'See the best date at a glance',
      'Pick dates, send a link',
      'Nobody needs to sign up',
      'Straight into your calendar',
      'Not even we can read it',
    ],
  },
};
