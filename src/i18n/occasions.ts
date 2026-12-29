import type { Occasion } from '@/lib/occasions';
import type { Locale } from './locales';

type Pair = readonly [title: string, body: string];
export type OccasionText = {
  /** 用途の名前。ほかのページからのリンクにも使う */
  readonly name: string;
  readonly title: string;
  readonly description: string;
  /** 見出しは、言葉の途中で改行しないように区切って持つ */
  readonly heading: readonly string[];
  readonly lead: string;
  readonly tips: readonly Pair[];
  /** そのまま送れる文。リンクは送る人が足す */
  readonly messages: readonly Pair[];
  readonly questions: readonly Pair[];
};
type Shared = {
  readonly start: string;
  readonly sample: string;
  readonly pick: string;
  readonly tips: string;
  readonly messages: string;
  readonly messagesNote: string;
  readonly questions: string;
  readonly others: string;
};

export const occasionShared: Record<Locale, Shared> = {
  ja: {
    start: 'この内容で始める',
    sample: '最初から入っている内容',
    pick: 'あとは、日を選ぶだけ（例）',
    tips: '早く決めるコツ',
    messages: 'そのまま送れる文例',
    messagesNote: '〔 〕の中を書き換えて使ってください。',
    questions: 'よくある質問',
    others: 'ほかの集まり',
  },
  en: {
    start: 'Start with this',
    sample: 'Already filled in for you',
    pick: 'Just pick the dates, for example',
    tips: 'How to settle it quickly',
    messages: 'Messages you can send',
    messagesNote: 'Replace the parts in [brackets].',
    questions: 'Questions',
    others: 'Other get-togethers',
  },
};

export const occasionText: Record<Locale, Record<Occasion, OccasionText>> = {
  ja: {
    drinks: {
      name: '飲み会',
      title: '飲み会の日程調整｜登録なし・そのまま送れる文例つき｜hidori',
      description:
        '飲み会の候補日を選んで、リンクを送るだけ。参加者は登録なしで○△×を押せます。案内・催促・決定の連絡にそのまま使える文例と、幹事のコツも紹介します。',
      heading: ['飲み会の日程を、', 'トークを遡らずに', '決める。'],
      lead: '候補の日を選んでリンクを送ると、行ける人の多い順に並びます。返事を数える手間がなくなります。',
      tips: [
        [
          '金曜と土曜をまとめて選ぶ',
          'カレンダーの曜日を押すと、表示中の同じ曜日が全部入ります。候補は4〜6日に絞ると、答える人が楽です。',
        ],
        [
          '主役を「外せない人」にする',
          '歓送迎会や誕生日なら、主役に★を付けます。主役が来られない日は順位が下がります。★は幹事にしか見えません。',
        ],
        [
          '期限は、お店の予約から逆算する',
          '人数を伝える日の2〜3日前を回答期限にすると、催促する時間が残ります。',
        ],
        [
          '遅れて来る人は△とコメントで',
          '「20時からなら行けます」のように書いてもらえば、×で終わらせずに済みます。',
        ],
      ],
      messages: [
        [
          '最初の案内',
          '〔歓迎会〕をやります！\n行ける日を教えてください。登録なしで、○△×を押すだけです。\n〔5/10（月）〕までにお願いします。',
        ],
        [
          'まだの人への催促',
          '〔歓迎会〕の日程、明日で締め切ります。\nお店を予約するので、まだの人は1分だけお願いします！\n迷っている日は△で大丈夫です。',
        ],
        [
          '決まったときの連絡',
          '〔歓迎会〕は〔5/14（金）19:00〕に決まりました！\nお店は〔店名〕、会費は〔4,000円〕くらいです。\n行けなくなったら、〔前日〕までに連絡をください。',
        ],
      ],
      questions: [
        [
          'LINE のグループに送れますか？',
          '送れます。スマホなら共有の画面から LINE を選ぶだけです。参加者はアプリを入れなくても答えられます。',
        ],
        [
          'ほかの人の回答は見えますか？',
          'リンクを知っている人には、名前と都合が見えます。参加者だけのグループに送ってください。',
        ],
        [
          'あとから候補の日を足せますか？',
          '足せます。もう答えた人が次に開くと、足した日だけを聞きます。',
        ],
      ],
    },
    reunion: {
      name: '同窓会',
      title: '同窓会の日程調整｜登録なしで全員に聞ける・文例つき｜hidori',
      description:
        '久しぶりの同級生にも、リンクを送るだけで都合を聞けます。登録はいらず、300人まで回答できます。同窓会の案内・催促・決定の文例と、日取りを決める順番も紹介します。',
      heading: ['久しぶりの全員に、', 'リンクひとつで', '都合を聞く。'],
      lead: '連絡先がばらばらでも大丈夫です。LINE でもメールでも、同じリンクを送れば回答は1か所に集まります。',
      tips: [
        [
          '先に、時期だけを聞く',
          '「お盆」「年末」「5月の連休」のような言葉も候補にできます。時期が決まってから日にちを聞くと、まとまりやすくなります。',
        ],
        [
          '恩師の都合を優先する',
          '恩師や遠くから来る人に★を付けると、その人が来られる日が上に並びます。★は幹事にしか見えません。',
        ],
        [
          '名前は旧姓も書いてもらう',
          '「山田（旧姓 佐藤）」のように書いてもらうと、だれの回答か迷いません。案内文に一言入れておきましょう。',
        ],
        ['海外にいる人にも同じリンクで', '時差があるときは、見ている人の時刻も並べて表示します。'],
      ],
      messages: [
        [
          '最初の案内',
          'お久しぶりです。〔3年2組〕の〔佐藤〕です。\n〔夏〕に同窓会を開きたいと思っています。来られそうな日を教えてください。\n登録なしで答えられます。名前は旧姓も書いてもらえると助かります。\n〔6/30（水）〕までにお願いします。',
        ],
        [
          '連絡先を知らない人へ広げる',
          '〔3年2組〕の同窓会の日程を聞いています。\n〔鈴木さん〕〔田中さん〕とつながっている人がいたら、このリンクを本人に送ってもらえますか？',
        ],
        [
          '決まったときの連絡',
          '同窓会は〔8/14（土）18:00〕に決まりました。\n会場は〔会場名〕、会費は〔6,000円〕の予定です。\n出欠が変わるときは、〔7/31〕までに〔佐藤〕へ知らせてください。',
        ],
      ],
      questions: [
        ['何人まで答えられますか？', '1つの日程で300人までです。候補は60件まで入れられます。'],
        [
          '名前や回答は、だれが見られますか？',
          'リンクを知っている人だけです。名前と回答は端末で暗号化するので、運営者にも読めません。SNS など、だれでも見られる場所には貼らないでください。',
        ],
        [
          '期限を過ぎた人は答えられますか？',
          '幹事が期限を延ばすと、同じリンクからまた答えられます。幹事が代わりに入れることもできます。',
        ],
      ],
    },
    club: {
      name: 'サークル・練習',
      title: 'サークル・練習の日程調整｜登録なし・昼と夜も聞ける｜hidori',
      description:
        'サークルや部活、バンド、草野球の練習日を、リンクひとつで聞けます。同じ日の昼と夜も分けて候補にできます。登録なし・無料。募集と締め切り前の文例も紹介します。',
      heading: ['次の練習日を、', '練習の帰り道に', '決める。'],
      lead: '候補の日をまとめて選んで、グループに送るだけ。人数が足りる日が、ひと目で分かります。',
      tips: [
        [
          '同じ曜日をまとめて選ぶ',
          'カレンダーの「土」を押すと、表示中の土曜が全部入ります。都合の悪い日だけ、もう一度押して外します。',
        ],
        [
          '昼と夜を分けて聞く',
          '「昼と夜」を押してから日を選ぶと、1日に2つの候補ができます。場所の空きに合わせて選べます。',
        ],
        [
          'いないと始まらない人に★を',
          'ドラムやキーパー、鍵を持っている人に★を付けると、その人が来られる日が上に並びます。',
        ],
        [
          '人数は、棒の長さで見る',
          '候補ごとに、行ける人とたぶん行ける人を帯で出します。最低人数に届く日がすぐ見つかります。',
        ],
      ],
      messages: [
        [
          '最初の案内',
          '〔6月〕の練習日を決めます。\n行ける日に○、遅れるなら△を付けてください。\n〔体育館〕を予約するので、〔5/25（火）〕までにお願いします。',
        ],
        [
          '締め切り前のひと押し',
          'あと〔2人〕で〔試合形式〕ができます！\nまだの人は、今日中に○△×だけお願いします。',
        ],
        [
          '決まったときの連絡',
          '次の練習は〔6/5（土）13:00〕、場所は〔第一体育館〕です。\n持ち物は〔ビブス・飲み物〕。\n急に来られなくなったら、このグループに書いてください。',
        ],
      ],
      questions: [
        [
          '練習日を何日も決められますか？',
          'いまは、1つの日程で決められるのは1日です。毎回の練習ごとに日程を作ってください。',
        ],
        [
          'スマホが苦手な人の分はどうしますか？',
          '電話などで聞いて、幹事が代わりに回答を入れられます。',
        ],
        ['お金はかかりますか？', 'かかりません。広告もありません。'],
      ],
    },
  },
  en: {
    drinks: {
      name: 'Dinner and drinks',
      title: 'Plan dinner or drinks with a group, no sign-up | hidori',
      description:
        'Pick a few evenings, send one link, and see which night most people can make. No sign-up. Includes messages for inviting, reminding and confirming.',
      heading: ['Pick the night', 'without scrolling', 'through the chat.'],
      lead: 'Choose some evenings and send a link. Nights are ranked by how many can come, so there is nothing to count.',
      tips: [
        [
          'Pick every Friday at once',
          'Tap a weekday on the calendar to add all of them that are shown. Four to six options are easy to answer.',
        ],
        [
          'Star the guest of honor',
          'For a birthday or a farewell, star that person. Nights they cannot make rank lower. Only you see the star.',
        ],
        [
          'Work back from the booking',
          'Set the deadline two or three days before the restaurant needs a number, so you have time to remind people.',
        ],
        [
          'Let latecomers say maybe',
          'A comment like “I can come from 8” keeps them in, instead of a plain no.',
        ],
      ],
      messages: [
        [
          'The invitation',
          'Let’s get together for [Sam’s birthday]!\nWhich evenings work for you? No sign-up, just tap yes, maybe or no.\nPlease answer by [Monday].',
        ],
        [
          'A friendly reminder',
          'I’m closing the poll for [Sam’s birthday] tomorrow so I can book a table.\nIf you haven’t answered, it takes a minute. Not sure? Maybe is fine!',
        ],
        [
          'The final date',
          '[Sam’s birthday] is on [Friday, May 14 at 7 pm]!\nWe’re going to [restaurant], about [$40] each.\nIf your plans change, tell me by [Thursday].',
        ],
      ],
      questions: [
        [
          'Do people need an app?',
          'No. They open the link in any browser and answer without an account.',
        ],
        [
          'Can people see each other’s answers?',
          'Yes, anyone who knows the link can. Send it only to the people you invite.',
        ],
        [
          'Can I add another evening later?',
          'Yes. People who already answered are asked about just that one the next time they open the link.',
        ],
      ],
    },
    reunion: {
      name: 'Class reunion',
      title: 'Find a date for a class reunion, no sign-up | hidori',
      description:
        'Ask everyone with one link, even if you only have an email for some and a chat for others. Up to 300 people can answer without an account. Sample messages included.',
      heading: ['One link', 'for everyone', 'you’ve missed.'],
      lead: 'It does not matter how you reach people. Send the same link by chat or email, and the answers come together in one place.',
      tips: [
        [
          'Ask about the season first',
          'Options can be words, like “summer break” or “end of December”. Agree on that, then ask about the dates.',
        ],
        [
          'Put your teacher first',
          'Star a teacher or someone coming from far away, and the dates they can make move up. Only you see the star.',
        ],
        [
          'Ask for the name people remember',
          'Someone may have a new last name. Asking for both saves you from guessing who answered.',
        ],
        [
          'Include friends abroad',
          'When people are in another time zone, their own time is shown next to it.',
        ],
      ],
      messages: [
        [
          'The invitation',
          'Hi, it’s [Alex] from the class of [2010]!\nWe’d love to have a reunion this [summer]. Which dates could you make?\nNo sign-up needed. Please add the name you had at school.\nAnswer by [June 30].',
        ],
        [
          'Reaching everyone else',
          'We’re finding a date for the [2010] reunion.\nIf you’re in touch with [Jamie] or [Chris], could you send them this link?',
        ],
        [
          'The final date',
          'The reunion is on [Saturday, August 14 at 6 pm]!\nWe’ll be at [venue], about [$60] each.\nIf anything changes, tell [Alex] by [July 31].',
        ],
      ],
      questions: [
        ['How many people can answer?', 'Up to 300 per schedule, with up to 60 options.'],
        [
          'Who can see names and answers?',
          'Only people who know the link. Names and answers are encrypted on the device, so not even we can read them. Please do not post the link in public.',
        ],
        [
          'What if someone misses the deadline?',
          'Extend it, and the same link works again. You can also add an answer for them.',
        ],
      ],
    },
    club: {
      name: 'Clubs and practice',
      title: 'Schedule club practice or band rehearsal, no sign-up | hidori',
      description:
        'Find the next practice date for your team, club or band with one link. Ask about day and night on the same date. Free, no sign-up, with sample messages.',
      heading: ['Set the next', 'practice before', 'you get home.'],
      lead: 'Pick the dates together and send them to the group. You see at a glance which day has enough people.',
      tips: [
        [
          'Pick every Saturday at once',
          'Tap Sat on the calendar to add all that are shown, then tap the ones that do not work to remove them.',
        ],
        [
          'Ask about day and night',
          'Press “Day and night” before picking dates, and each date gets two options to match the venue.',
        ],
        [
          'Star who you can’t play without',
          'The drummer, the goalkeeper, whoever has the key. Dates they can make move to the top.',
        ],
        [
          'Read the bars',
          'Each option shows who can come and who might, so a day with enough players is easy to spot.',
        ],
      ],
      messages: [
        [
          'The invitation',
          'Let’s set the practice for [June].\nTap yes for the days you can make, or maybe if you’ll be late.\nI’m booking [the gym], so please answer by [Tuesday].',
        ],
        [
          'One last push',
          'We need [two] more people for [a full match]!\nIf you haven’t answered, please do it today.',
        ],
        [
          'The final date',
          'Next practice: [Saturday, June 5 at 1 pm] at [the main gym].\nBring [water and a bib].\nIf you can’t make it, post it in this group.',
        ],
      ],
      questions: [
        [
          'Can I choose several dates?',
          'For now, each schedule ends with one date. Please make one for each practice.',
        ],
        [
          'What about people who don’t use a phone?',
          'Ask them in person, and add the answer for them.',
        ],
        ['Does it cost anything?', 'No. There are no ads either.'],
      ],
    },
  },
};
