import { defaultLocale, isLocale, localizePath, splitLocale } from '@/i18n/locales';
import type { CalendarEvent } from './domain/time';
import { OLD_HOST, PUBLIC_PAGES, SITE } from './site';

/*
 * iPhone・Android のアプリとして動くときだけの違いをまとめる。
 * プラグインはアプリの中でだけ読み込み、Web で開く人には余分な JS を送らない。
 */
type Bridge = { isNativePlatform?: () => boolean; getPlatform?: () => string };
const bridge = () =>
  typeof window === 'undefined' ? undefined : (window as Window & { Capacitor?: Bridge }).Capacitor;
export const isApp = (): boolean => !!bridge()?.isNativePlatform?.();
/** 人に送るリンクと API の宛先。アプリの中の URL は、ほかの人には開けない */
export const publicOrigin = (): string => (isApp() ? SITE.origin : window.location.origin);

/** 触れて分かる合図。鳴らせなくても操作には影響しない */
export async function tick(): Promise<void> {
  if (!isApp()) return;
  try {
    const { Haptics, NotificationType } = await import('@capacitor/haptics');
    await Haptics.notification({ type: NotificationType.Success });
  } catch {
    /* 合図のない端末 */
  }
}
/** 共有の画面を開く。'closed' は、送らずに閉じたとき */
export async function shareText(text: string): Promise<'done' | 'closed' | 'failed'> {
  try {
    if (isApp()) {
      const { Share } = await import('@capacitor/share');
      await Share.share({ text });
    } else {
      // text と url を分けると、片方しか受け取らないアプリがある。リンクが落ちないように1つにする
      await navigator.share({ text });
    }
    return 'done';
  } catch (error) {
    const { name = '', message = '' } = error as Error;
    return name === 'AbortError' || /cancel/i.test(message) ? 'closed' : 'failed';
  }
}
export const canShare = (): boolean =>
  isApp() || ('share' in navigator && window.matchMedia('(pointer: coarse)').matches);

/** 端末の「予定を追加」の画面を、内容を入れた状態で開く（ios/ と android/ の CalendarPlugin） */
export async function addToCalendar(event: CalendarEvent): Promise<void> {
  const { registerPlugin } = await import('@capacitor/core');
  await registerPlugin<{ add: (event: CalendarEvent) => Promise<void> }>('Calendar').add(event);
}

/** 標準の「評価」の画面を頼む。出すかどうかと回数は iPhone が決める。続けて頼まないように、間をあける */
const ASKED = 'hidori:asked';
const REST = 120 * 86_400_000;
export async function askReview(): Promise<void> {
  if (!isApp() || Date.now() - Number(window.localStorage.getItem(ASKED) ?? 0) < REST) return;
  try {
    const { registerPlugin } = await import('@capacitor/core');
    await registerPlugin<{ ask: () => Promise<void> }>('Review').ask();
    const now = String(Date.now());
    window.localStorage.setItem(ASKED, now);
    mirror(ASKED, now);
  } catch {
    /* 評価の画面がない端末 */
  }
}

/** 端末の中で予約する知らせ。サーバーは使わない */
export type Notice = { readonly title: string; readonly body: string; readonly at: Date };
/** 日程の番号を、端末が受け取れる整数にする */
const noticeId = (event: string): number =>
  [...event].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 2_147_483_647, 7);
/** 知らせを出してよいか、本人に聞く。聞き終えていれば、前の答えを返す */
export async function allowNotices(): Promise<boolean> {
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    return (await LocalNotifications.requestPermissions()).display === 'granted';
  } catch {
    return false;
  }
}
/** 日程の知らせを1つ予約する。null なら取り消す。同じ日程の前の予約は置き換わる */
export async function setNotice(event: string, notice: Notice | null): Promise<void> {
  if (!isApp()) return;
  const id = noticeId(event);
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    if (notice)
      await LocalNotifications.schedule({
        notifications: [
          {
            id,
            title: notice.title,
            body: notice.body,
            schedule: { at: notice.at },
            extra: { event },
          },
        ],
      });
    else await LocalNotifications.cancel({ notifications: [{ id }] });
  } catch {
    /* 知らせを出せない端末 */
  }
}

/*
 * 端末が WebView の保存を消しても開けるように、日程の一覧と鍵を OS の設定領域にも写す。
 */
export function mirror(name: string, value: string | null): void {
  if (!isApp()) return;
  void import('@capacitor/preferences')
    .then(({ Preferences: store }) =>
      value === null ? store.remove({ key: name }) : store.set({ key: name, value }),
    )
    .catch(() => undefined);
}
async function restore(): Promise<boolean> {
  const { Preferences } = await import('@capacitor/preferences');
  const { keys } = await Preferences.keys();
  const lost = keys.filter((key) => key.startsWith('hidori:') && !window.localStorage.getItem(key));
  for (const key of lost) {
    const { value } = await Preferences.get({ key });
    if (value) window.localStorage.setItem(key, value);
  }
  return lost.length > 0;
}

/** Web を端末に入れて、アプリとして開いているとき（Microsoft Store 版を含む） */
const isInstalled = (): boolean => window.matchMedia('(display-mode: standalone)').matches;

const LANGUAGE = 'hidori:language';
/** アプリで選んだ言語を覚える。ブラウザでは URL が言語を決めるので使わない */
export const rememberLanguage = (code: string): void => {
  if (!isApp() && !isInstalled()) return;
  window.localStorage.setItem(LANGUAGE, code);
  mirror(LANGUAGE, code);
};
function preferredLanguage() {
  const saved = window.localStorage.getItem(LANGUAGE) ?? '';
  if (isLocale(saved)) return saved;
  const device = navigator.language.split('-')[0];
  return isLocale(device) ? device : 'en';
}

/** 届いたリンクを、アプリの中の同じ画面の場所に直す。よそのリンクなら空 */
function insideApp(link: string): string {
  if (!URL.canParse(link)) return '';
  const { host, pathname, search, hash } = new URL(link);
  return host === SITE.host || host === OLD_HOST ? `${pathname}${search}${hash}` : '';
}
function go(place: string): void {
  const { pathname, search, hash } = window.location;
  if (!place || place === `${pathname}${search}${hash}`) return;
  const samePage = place.split('#')[0] === `${pathname}${search}`;
  window.location.assign(place);
  // # だけの違いでは読み込み直されない
  if (samePage) window.location.reload();
}
/** アプリの起動時に一度だけ行うことと、開いている間に届くリンクの受け取り */
export async function startApp(): Promise<void> {
  if (!isApp()) return;
  const [{ App }, { StatusBar, Style }] = await Promise.all([
    import('@capacitor/app'),
    import('@capacitor/status-bar'),
  ]);
  void StatusBar.setStyle({ style: Style.Light }).catch(() => undefined);
  await App.addListener('appUrlOpen', ({ url }) => go(insideApp(url)));
  let opened = false;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
    const { event = '' } = (notification.extra ?? {}) as { event?: string };
    const saved = window.localStorage.getItem(`hidori:event:${event}`);
    if (!saved) return;
    opened = true;
    const { key } = JSON.parse(saved) as { key: string };
    go(`${localizePath(`/e/${event}`, preferredLanguage())}#${key}`);
  }).catch(() => undefined);
  // Android の「戻る」。前の画面がなければ、アプリを閉じずに裏へ回す
  await App.addListener('backButton', ({ canGoBack }) =>
    canGoBack ? window.history.back() : void App.minimizeApp(),
  );
  if (window.sessionStorage.getItem('hidori:started')) return;
  window.sessionStorage.setItem('hidori:started', '1');
  const restored = await restore().catch(() => false);
  const launch = insideApp((await App.getLaunchUrl())?.url ?? '');
  if (opened) return;
  if (launch) go(launch);
  else if (!openInOwnLanguage() && restored) window.location.reload();
}
/** 起動時の画面は日本語なので、選んだ言語か端末の言語に移る */
function openInOwnLanguage(): boolean {
  const language = preferredLanguage();
  const { locale, path } = splitLocale(window.location.pathname);
  if (locale !== defaultLocale || locale === language) return false;
  go(localizePath(path, language));
  return true;
}
/**
 * 前の公開先に来た人を、いまの公開先の同じページへ送る。
 * 日程や鍵は公開先ごとにブラウザに残るので、使ったことのある人と、端末に入れて使う人は動かさない。
 */
export function moveToSite(used: boolean): void {
  const { host, pathname, search, hash } = window.location;
  if (host !== OLD_HOST || used || isInstalled()) return;
  if (PUBLIC_PAGES.includes(splitLocale(pathname).path))
    window.location.replace(`${SITE.origin}${pathname}${search}${hash}`);
}
/** 端末に入れた Web の起動時に一度だけ行うこと */
export function startInstalled(): void {
  if (!isInstalled() || window.sessionStorage.getItem('hidori:started')) return;
  window.sessionStorage.setItem('hidori:started', '1');
  // 届いたリンクで開いたときは、その言語のままにする
  if (window.location.pathname === '/') openInOwnLanguage();
}
