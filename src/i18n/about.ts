import type { Locale } from './locales';

const ja = {
  title: 'hidori｜登録なしで、集まる日が決まる日程調整アプリ',
  description:
    '候補の日を選んでリンクを送るだけ。登録も広告もいりません。名前と回答は端末で暗号化するので、運営者にも読めません。',
  /** 見出しは、言葉の途中で改行しないように区切って持つ */
  heading: ['リンクを送れば、', '集まる日が', '見えてくる。'],
  lead: '候補の日を選んで送るだけ。答える人も、登録はいりません。',
  start: '日程を作る',
  iphone: 'iPhone 版（App Store）',
  windows: 'Windows 版（Microsoft Store）',
  demo: {
    label: '回答の見本',
    title: 'あなたの都合は？',
    note: '見本です。押すと、下の日が変わります。',
    you: 'あなた',
    people: ['はる', 'りく'],
    event: 'チームの食事会',
  },
  steps: {
    title: '決まるまで、3つだけ',
    dates: '候補の日を選ぶ',
    datesText: 'カレンダーを押すだけです。曜日を押すと、その月の同じ曜日をまとめて選べます。',
    send: 'リンクを送る',
    sendText: 'スマホなら、そのまま LINE などへ送れます。相手はリンクを開いて ○△× を押すだけです。',
    decide: '集まる日を決める',
    decideText:
      '行ける人の多い順に並びます。決めると、参加者が同じリンクを開いたときにも表示されます。',
  },
  sealed: {
    title: ['運営者にも、', '読めません'],
    text: '名前も回答も、端末で暗号化してから送ります。読むための鍵はリンクの中にだけあり、サーバーには届きません。',
    seen: 'リンクを持つ人に見える回答',
    stored: '運営者に見える回答',
    note: '上の見本で押した答えを、いまこの端末で暗号化したものです。',
  },
  features: {
    title: '細かいところまで',
    items: [
      [
        '外せない人を選べる',
        '主役や先生など、欠かせない人が来られる日を上に並べます。印は幹事にしか見えません。',
      ],
      [
        '送れなくても消えない',
        '電波が切れても入力は残ります。もう一度送っても、回答は二重になりません。',
      ],
      [
        '決まった日をカレンダーに',
        'Google カレンダーと iPhone のカレンダーに、そのまま入れられます。',
      ],
      ['海外にいる人とも', '時差があるときは、見ている人の時刻も並べて出します。'],
      ['日付でなくてもいい', '「2月の第1週」のような、言葉の候補も入れられます。'],
      ['あとから直せる', '候補を足すと、答えた人が次に開いたとき、足した日だけを聞きます。'],
    ],
  },
  questions: {
    title: 'よくある質問',
    items: [
      ['お金はかかりますか？', 'かかりません。広告もありません。'],
      [
        '回答は、ほかの人に見えますか？',
        'リンクを知っている人には見えます。参加者以外が見る場所には、リンクを貼らないでください。',
      ],
      ['何人まで使えますか？', '1つの日程で300人まで答えられます。候補は60件までです。'],
      ['いつ消えますか？', '幹事が消したとき、または1年間更新がなかったときに消えます。'],
    ],
  },
  occasions: 'こんな集まりに',
  end: 'つぎは、いつ集まる？',
  sibling: '集まったあとの割り勘は WARICA',
  source: 'ソースコード',
};
type Shape<T> = T extends string ? string : { readonly [K in keyof T]: Shape<T[K]> };
export type AboutText = Shape<typeof ja>;

const en: AboutText = {
  title: 'hidori | Find a date together, no sign-up',
  description:
    'Pick some dates and send a link. No sign-up and no ads. Names and answers are encrypted on your device, so not even we can read them.',
  heading: ['Send a link.', 'See when everyone', 'can meet.'],
  lead: 'Pick some dates and send them. Nobody has to sign up, not even to answer.',
  start: 'Create a schedule',
  iphone: 'iPhone app (App Store)',
  windows: 'Windows app (Microsoft Store)',
  demo: {
    label: 'Sample answers',
    title: 'When are you free?',
    note: 'This is a sample. Tap, and the date below changes.',
    you: 'You',
    people: ['Alex', 'Sam'],
    event: 'Team dinner',
  },
  steps: {
    title: 'Three steps to a date',
    dates: 'Pick some dates',
    datesText: 'Tap them on the calendar. Tap a weekday to pick every one of them that month.',
    send: 'Send the link',
    sendText:
      'On a phone, send it straight to a chat app. People open it and tap yes, maybe or no.',
    decide: 'Choose the date',
    decideText:
      'Dates are ranked by how many can come. Everyone sees your choice on the same link.',
  },
  sealed: {
    title: ['Not even we', 'can read it'],
    text: 'Names and answers are encrypted on your device before they are sent. The key to read them is only inside the link and never reaches the server.',
    seen: 'Your answer, for people with the link',
    stored: 'The same answer, as we see it',
    note: 'This is your answer from the sample above, encrypted on this device just now.',
  },
  features: {
    title: 'The details matter',
    items: [
      [
        'Mark who must be there',
        'Dates that work for the people you cannot do without come first. Only the organizer sees the mark.',
      ],
      [
        'Nothing lost when sending fails',
        'Your input stays if the connection drops. Sending again never answers twice.',
      ],
      [
        'Add it to your calendar',
        'Put the chosen date straight into Google Calendar or the iPhone calendar.',
      ],
      [
        'Works across time zones',
        'When people are in another time zone, their own time is shown next to it.',
      ],
      ['Not only dates', 'Options can be words too, like “first week of February”.'],
      [
        'Change it later',
        'Add a date, and people are asked about just that one the next time they open the link.',
      ],
    ],
  },
  questions: {
    title: 'Questions',
    items: [
      ['Does it cost anything?', 'No. There are no ads either.'],
      [
        'Can others see my answer?',
        'Anyone who knows the link can. Do not post the link where others can see it.',
      ],
      ['How many people can answer?', 'Up to 300 people per schedule, with up to 60 options.'],
      ['When is it deleted?', 'When the organizer deletes it, or after a year without changes.'],
    ],
  },
  occasions: 'Made for get-togethers like these',
  end: 'When will you meet next?',
  sibling: 'Split the bill afterwards with WARICA',
  source: 'Source code',
};
export const aboutText: Record<Locale, AboutText> = { ja, en };
