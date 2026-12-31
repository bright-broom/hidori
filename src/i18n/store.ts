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
    name: '日程調整 hidori - 飲み会や旅行の出欠確認',
    subtitle: '登録なし・広告なしのスケジュール調整',
    short:
      '候補の日を選んでリンクを送るだけ。答える人も登録いらずの日程調整アプリ。広告なし・無料。',
    keywords: [
      '予定',
      'カレンダー',
      'アンケート',
      '投票',
      '候補日',
      '幹事',
      '会議',
      '打ち合わせ',
      'ミーティング',
      '歓迎会',
      '送別会',
      '歓送迎会',
      '新年会',
      '忘年会',
      '同窓会',
      '女子会',
      'サークル',
      '部活',
      '練習',
      'グループ',
      '友達',
      'イベント',
      '参加',
      '共有',
    ],
    description: `候補の日を選んで、リンクを送るだけ。みんなの都合が集まり、いちばん集まれる日が分かります。

答える人は、アプリも登録もいりません。届いたリンクを開いて、○△×を押すだけです。

■ 使い方
1. カレンダーを横になぞって、候補の日を選ぶ
2. リンクを送る
3. 行ける人の多い順に並んだ日から決める

■ 細かいところまで
・行ける日だけ押せば、残りは×にして送れる
・「19:00〜21:00」のように、終わりの時刻も入れられる
・合宿や練習のように、何日か決められる
・回答を幹事だけに見せる設定で、面談の日程にも使える
・まだの人への催促の文を、アプリが用意
・締め切りの前日に、幹事へお知らせ
・主役や先生など「外せない人」が来られる日を上に並べる（印は幹事にしか見えません）
・決まった日を、端末のカレンダーに追加
・回答の期限を決められる
・時差があるときは、見ている人の時刻も表示
・「2月の第1週」のような、言葉の候補も使える
・あとから候補を足すと、足した日だけを聞く
・候補の日を動かしても、届いた回答は消えない
・同じ顔ぶれの次の日程も、前の内容から作れる
・電波が切れても入力は残り、送り直しても二重にならない

■ 名前と回答は、運営者にも読めません
イベント名、候補、名前、回答、コメントは、端末で暗号化してから預けます。読むための鍵はリンクの中にだけあり、サーバーには届きません。リンクを知っている人は中身を見られるので、参加者だけに送ってください。

無料で、広告はありません。`,
    captions: [
      '登録なし、広告なし。集まれる日がすぐ分かる',
      '候補の日を選んで、送るだけ',
      '答える人も、登録はいりません',
      '決まったら、カレンダーへ',
      '名前と回答は、運営者にも読めません',
    ],
  },
  en: {
    name: 'Group Schedule Poll - hidori',
    subtitle: 'Find a date, no sign-up or ads',
    short: 'Pick dates, send a link, see when everyone can meet. No sign-up, no ads, free.',
    keywords: [
      'scheduling',
      'meeting',
      'availability',
      'planner',
      'calendar',
      'event',
      'rsvp',
      'vote',
      'party',
      'dinner',
      'trip',
      'friends',
      'team',
      'club',
    ],
    description: `Pick some dates and send a link. Answers come together, and you see the date that works best.

People who answer need no app and no account. They open the link and tap yes, maybe or no.

HOW IT WORKS
1. Slide across the calendar to pick dates
2. Send the link
3. Choose from dates ranked by how many can come

THE DETAILS
• Tap only the days you can make, and send no to the rest
• Give a start and end time, like 19:00–21:00
• Choose more than one day, for practices or trips
• Show answers only to the organizer, for one-to-one meetings
• Get a ready-made reminder for people who haven’t answered
• Be notified the day before answers close
• Put dates first that work for the people who must be there (only the organizer sees who they are)
• Add the chosen date to your device calendar
• Set a deadline for answers
• See times in your own time zone
• Use words as options, like “first week of February”
• Add a date later, and people are asked about just that one
• Move a date without losing its answers
• Start the next one from the last, with the same details
• Nothing is lost if the connection drops, and sending again never answers twice

NOT EVEN WE CAN READ IT
The event name, options, names, answers and comments are encrypted on your device before they are stored. The key is only inside the link and never reaches the server. Anyone who knows the link can see the schedule, so send it only to the people you invite.

Free, with no ads.`,
    captions: [
      'No sign-up, no ads. See the best date.',
      'Pick dates, send a link',
      'Nobody needs to sign up',
      'Straight into your calendar',
      'Not even we can read it',
    ],
  },
};
