/*
 * リンクの画像（og-*.png）とホーム画面のアイコンを作る。文や色を変えたら動かし直す。
 *   CHROME_PATH=… pnpm images
 */
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { palette } from '../src/design/theme';
import { en } from '../src/i18n/messages/en';
import { ja } from '../src/i18n/messages/ja';

const icon = await readFile('public/icon.svg', 'utf8');
const font = (await readFile('src/design/fonts/red-hat-display-latin.woff2')).toString('base64');
const style = `<style>
  @font-face { font-family: N; src: url(data:font/woff2;base64,${font}); font-weight: 300 900; unicode-range: U+0020-007E }
  * { box-sizing: border-box; margin: 0 }
  body { font-family: N, 'Hiragino Sans', 'Noto Sans CJK JP', sans-serif; color: ${palette.main}; font-weight: 800 }
  .og { width: 1200px; height: 630px; background: ${palette.accent}; padding: 72px 80px; display: flex; flex-direction: column; justify-content: space-between }
  .brand { display: flex; align-items: center; gap: 20px; font-size: 44px }
  .brand svg { width: 72px; height: 72px }
  h1 { font-size: 118px; letter-spacing: -.03em; line-height: 1.1 }
  .days { display: flex; gap: 21px }
  .day { background: ${palette.paper}; border-radius: 34px; padding: 26px 34px; display: flex; align-items: center; gap: 18px; font-size: 44px }
  .day svg { width: 50px; height: 50px; fill: none; stroke: ${palette.main}; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round }
</style>`;
const marks = [
  '<circle cx="12" cy="12" r="8.5"/>',
  '<path d="M12 4 21 20H3Z"/>',
  '<path d="m5 5 14 14M19 5 5 19"/>',
];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [locale, { site, answer }] of Object.entries({ ja, en })) {
  // 実際の候補日と間違えられないように、日付は入れない
  const labels = [answer.yes, answer.maybe, answer.no];
  const days = marks.map(
    (mark, index) =>
      `<div class="day"><svg viewBox="0 0 24 24">${mark}</svg>${labels[index]}</div>`,
  );
  await page.setContent(
    `${style}<div class="og"><div class="brand">${icon}hidori</div><h1>${site.image}</h1><div class="days">${days.join('')}</div></div>`,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/og-${locale}.png` });
}
// iOS が角を丸めるので、角まで塗る
await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(
  `${style}<style>svg { width: 180px; height: 180px; display: block }</style>${icon.replace(' rx="9"', '')}`,
);
await page.screenshot({ path: 'public/apple-touch-icon.png' });
// Web アプリ（manifest）・iOS・Android のアイコン。maskable は端末が丸く切り抜くので、印を小さくする
const square = icon.replace(' rx="9"', '');
const inset = (scale: number) =>
  icon.replace(
    /<g transform="translate\(6 6\) scale\([\d.]+\)"/,
    `<g transform="translate(${17 - 12 * scale} ${17 - 12 * scale}) scale(${scale})"`,
  );
const targets: [string, string, number][] = [
  ['public/icons/any-192.png', icon, 192],
  ['public/icons/any-512.png', icon, 512],
  ['public/icons/maskable-192.png', inset(0.7).replace(' rx="9"', ''), 192],
  ['public/icons/maskable-512.png', inset(0.7).replace(' rx="9"', ''), 512],
  ['artifacts/icon-1024.png', square, 1024],
  ['artifacts/mark-480.png', icon, 480],
];
await mkdir('public/icons', { recursive: true });
await mkdir('artifacts', { recursive: true });
for (const [path, svg, size] of targets) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>* { margin: 0 } svg { width: ${size}px; height: ${size}px; display: block }</style>${svg}`,
  );
  await page.screenshot({ path, omitBackground: true });
}
await browser.close();
