/*
 * ストアに載せる画像を、実際の画面から作る。文は src/i18n/store.ts。
 *   pnpm build && pnpm start（別のターミナル）→ pnpm images:store
 * artifacts/store/<言語>/ に出す（Git 管理外）。iPhone と同じ書体にするため macOS で動かす。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { webkit, type Browser, type Page } from '@playwright/test';
import { iconSvg } from '../src/design/mark';
import { palette } from '../src/design/theme';
import { aboutText } from '../src/i18n/about';
import { loadI18n } from '../src/i18n';
import { locales, type Locale } from '../src/i18n/locales';
import { storeText } from '../src/i18n/store';

const base = 'http://127.0.0.1:3200';
const today = new Date('2027-05-06T10:00:00+09:00');
const names = {
  ja: ['あおい', 'はる', 'りく', 'ゆい', 'そう'],
  en: ['Alex', 'Sam', 'Mia', 'Noah', 'Emma'],
};
const answers = ['2210', '2102', '2021', '2212', '1220'];
type Size = { width: number; height: number };

async function open(browser: Browser, locale: Locale, size: Size, app: boolean) {
  const context = await browser.newContext({
    viewport: size,
    deviceScaleFactor: app ? 3 : 2,
    isMobile: app,
    hasTouch: app,
    locale,
    timezoneId: 'Asia/Tokyo',
    bypassCSP: true,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(today);
  if (app) {
    // アプリの中だと判断させ、アプリと同じ表示にする。API は手元のサーバーへつなぎ替える
    // 関数で渡すと、tsx が足す補助関数がページに無くて動かないため、文字列で渡す
    await page.addInitScript(`
      window.androidBridge = { postMessage() {} };
      window.Capacitor = {
        isNativePlatform: () => true,
        PluginHeaders: [],
        nativePromise: async () => ({ url: '', keys: [], value: null }),
        nativeCallback: () => '1',
      };
      sessionStorage.setItem('hidori:started', '1');
    `);
    await page.route('https://hidori.bright-broom.com/api/**', async (route) => {
      const response = await route.fetch({ url: base + new URL(route.request().url()).pathname });
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      await route.fulfill({ response, headers: { ...response.headers(), ...cors } });
    });
  }
  return page;
}
async function scenes(browser: Browser, locale: Locale, size: Size, app: boolean) {
  const { messages: m, href } = loadI18n(locale);
  const shots: Buffer[] = [];
  const shot = async (page: Page) => {
    await page.waitForTimeout(500);
    return page.screenshot();
  };
  const page = await open(browser, locale, size, app);
  await page.goto(base + href('/'));
  const day = (date: number) =>
    page.locator('main button').filter({ hasText: new RegExp(`^${date}$`) });
  const title = page.getByLabel(m.create.name).filter({ visible: true });
  await title.fill(aboutText[locale].demo.event);
  for (const date of [14, 15, 21, 28]) await day(date).click();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.evaluate(() => window.scrollTo(0, 0));
  const create = await shot(page);
  await page.getByRole('button', { name: app ? m.create.send : m.create.make }).click();
  await page.getByText(m.send.empty).waitFor();
  const link = page.url();
  let answer = create;
  for (const [index, name] of names[locale].entries()) {
    const guest = await open(browser, locale, size, app);
    await guest.goto(link);
    await guest.getByLabel(m.answer.name, { exact: true }).fill(name);
    const label = { 2: m.answer.yes, 1: m.answer.maybe, 0: m.answer.no };
    for (const [row, mark] of [...answers[index]].entries())
      await guest
        .locator('main li')
        .nth(row)
        .locator(`[aria-label$=" ${label[mark as unknown as 0]}"]`)
        .click();
    if (index === 4) {
      await guest.evaluate(() => (document.activeElement as HTMLElement).blur());
      answer = await shot(guest);
    }
    await guest.getByRole('button', { name: m.answer.submit }).click();
    await guest.getByText(m.sent.title).waitFor();
    await guest.context().close();
  }
  await page.goto(link);
  await page.reload();
  await page.getByText(m.result.best, { exact: true }).waitFor();
  const result = await shot(page);
  await page.getByRole('button', { name: m.result.decide }).first().click();
  await page.getByRole('alertdialog').getByRole('button', { name: m.result.confirm }).click();
  await page.getByText(m.decided.title).first().waitFor();
  if (app) await page.getByRole('button', { name: m.decided.device }).waitFor();
  const decided = await shot(page);
  await page.goto(base + href('/privacy'));
  const privacy = await shot(page);
  await page.context().close();
  shots.push(result, create, answer, decided, privacy);
  return shots.map((image) => `data:image/png;base64,${image.toString('base64')}`);
}

const font = (locale: Locale) =>
  locale === 'ja' ? `'Hiragino Sans','Noto Sans CJK JP',sans-serif` : `N,'Avenir Next',sans-serif`;
const brand = (await readFile('src/design/fonts/red-hat-display-latin.woff2')).toString('base64');
async function compose(
  browser: Browser,
  locale: Locale,
  html: string,
  size: Size,
  scale: number,
  path: string,
) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: scale });
  await page.setContent(
    `<!doctype html><html lang="${locale}"><meta charset="utf-8"><style>
      @font-face{font-family:N;src:url(data:font/woff2;base64,${brand});font-weight:300 900}
      *{box-sizing:border-box;margin:0}body{font-family:${font(locale)};color:${palette.main};overflow:hidden}
      h1{font-weight:800;line-height:1.35;text-wrap:balance;word-break:auto-phrase;letter-spacing:-.01em}</style>${html}`,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  await page.screenshot({ path, type: 'jpeg', quality: 92 });
  await page.close();
}
/** 句読点と語の切れ目でだけ折り返す */
const phrases = (caption: string) =>
  caption
    .split(/(?<=[、。])/)
    .map((part) => `<span style="display:inline-block">${part}</span>`)
    .join('');
const phones = [
  {
    id: 'iphone-6.9',
    w: 440,
    h: 956,
    scale: 3,
    screen: { width: 402, height: 850 },
    inner: 358,
    type: 31,
  },
  {
    id: 'iphone-6.3',
    w: 402,
    h: 874,
    scale: 3,
    screen: { width: 402, height: 806 },
    inner: 326,
    type: 28,
  },
  {
    id: 'android',
    w: 360,
    h: 640,
    scale: 3,
    screen: { width: 402, height: 700 },
    inner: 262,
    type: 23,
  },
  {
    id: 'ipad-13',
    w: 1032,
    h: 1376,
    scale: 2,
    screen: { width: 834, height: 1043 },
    inner: 860,
    type: 56,
  },
];
const order = ['1-result', '2-create', '3-answer', '4-decided', '5-privacy'];
const mark = iconSvg({ ground: palette.accent, ink: palette.main, scale: 1.5 });
const icon = `data:image/svg+xml;base64,${Buffer.from(mark).toString('base64')}`;
const browser = await webkit.launch();
for (const { code: locale } of locales) {
  const { captions, ...text } = storeText[locale];
  const out = `artifacts/store/${locale}`;
  await mkdir(out, { recursive: true });
  await writeFile(`${out}/text.json`, JSON.stringify(text, null, 2));
  for (const { id, w, h, scale, screen, inner, type } of phones) {
    const images = await scenes(browser, locale, screen, true);
    const pad = w > 600;
    for (const [index, image] of images.entries())
      await compose(
        browser,
        locale,
        `<div style="width:${w}px;height:${h}px;background:${index % 2 ? palette.canvas : palette.accent};text-align:center;padding-top:${pad ? 90 : h * 0.06}px">
          <h1 style="font-size:${type}px;height:${type * 2.8}px;padding:0 7%;display:grid;align-content:center"><span>${phrases(captions[index])}</span></h1>
          <div style="width:${inner + 16}px;margin:${pad ? 50 : h * 0.032}px auto 0;padding:8px 8px 0;background:${palette.main};border-radius:${pad ? '36px 36px' : '48px 48px'} 0 0">
            <div style="background:${palette.canvas};border-radius:${pad ? '28px 28px' : '40px 40px'} 0 0;overflow:hidden">
              ${pad ? '' : `<div style="height:32px;padding-top:9px"><div style="width:80px;height:21px;margin:auto;border-radius:12px;background:${palette.main}"></div></div>`}
              <img src="${image}" style="display:block;width:100%">
            </div>
          </div>
        </div>`,
        { width: w, height: h },
        scale,
        `${out}/${id}-${order[index]}.jpg`,
      );
  }
  // Windows 用。Web と同じ PC 幅の画面をそのまま見せる
  const wide = await scenes(browser, locale, { width: 1360, height: 850 }, false);
  for (const [index, image] of wide.entries())
    await compose(
      browser,
      locale,
      `<div style="width:1920px;height:1080px;background:${index % 2 ? palette.canvas : palette.accent};text-align:center;padding-top:64px">
        <h1 style="font-size:56px">${captions[index]}</h1>
        <div style="width:1376px;margin:44px auto 0;padding:8px 8px 0;background:${palette.main};border-radius:28px 28px 0 0"><img src="${image}" style="display:block;width:100%;border-radius:20px 20px 0 0"></div>
      </div>`,
      { width: 1920, height: 1080 },
      1,
      `${out}/windows-${order[index]}.jpg`,
    );
  await compose(
    browser,
    locale,
    `<div style="width:1024px;height:500px;background:${palette.accent};display:flex;align-items:center;gap:48px;padding:0 72px">
      <img src="${icon}" style="width:200px"><div><p style="font:800 76px N">hidori</p><h1 style="font-size:38px;margin-top:10px">${text.subtitle}</h1></div>
    </div>`,
    { width: 1024, height: 500 },
    1,
    `${out}/play-feature.jpg`,
  );
}
await browser.close();
