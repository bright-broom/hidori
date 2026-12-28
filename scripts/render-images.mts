/*
 * リンクの画像（og-*.png）と、Web・iOS のアイコンを作る。文・色・印（src/design/mark.ts）を変えたら動かし直す。
 * Android のアイコンは、同じ形を ic_launcher_foreground.xml に書いてある。
 *   CHROME_PATH=… pnpm images
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { iconSvg } from '../src/design/mark';
import { palette } from '../src/design/theme';
import { en } from '../src/i18n/messages/en';
import { ja } from '../src/i18n/messages/ja';

const colors = { ground: palette.accent, ink: palette.main };
const icon = iconSvg({ ...colors, radius: 22 });
const square = iconSvg(colors);
// 柚子色の面には、印だけをそのまま置く。色を入れ替えた版は作らない
const onAccent = iconSvg({ ...colors, scale: 1.5 });
await writeFile('public/icon.svg', `${icon}\n`);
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
    `${style}<div class="og"><div class="brand">${onAccent}hidori</div><h1>${site.image}</h1><div class="days">${days.join('')}</div></div>`,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/og-${locale}.png` });
}
// 角まで塗るもの（square）は、端末が角を丸める。maskable は丸く切り抜かれるので、印を小さくする
const maskable = iconSvg({ ...colors, scale: 0.809 });
const ios = 'ios/App/App/Assets.xcassets';
const targets: [string, string, number][] = [
  ['public/apple-touch-icon.png', square, 180],
  ['public/icons/any-192.png', icon, 192],
  ['public/icons/any-512.png', icon, 512],
  ['public/icons/maskable-192.png', maskable, 192],
  ['public/icons/maskable-512.png', maskable, 512],
  [`${ios}/AppIcon.appiconset/AppIcon-512@2x.png`, square, 1024],
  [`${ios}/Splash.imageset/splash-mark.png`, icon, 160],
  [`${ios}/Splash.imageset/splash-mark@2x.png`, icon, 320],
  [`${ios}/Splash.imageset/splash-mark@3x.png`, icon, 480],
];
await mkdir('public/icons', { recursive: true });
for (const [path, svg, size] of targets) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>* { margin: 0 } svg { width: ${size}px; height: ${size}px; display: block }</style>${svg}`,
  );
  // App Store は透明を含むアイコンを受け付けないので、角まで塗るものは透明にしない
  await page.screenshot({ path, omitBackground: svg === icon });
}
// SVG を読まない相手が取りに来る favicon.ico。PNG を1枚入れるだけの入れ物で包む
await page.setViewportSize({ width: 48, height: 48 });
await page.setContent(
  `<style>* { margin: 0 } svg { width: 48px; height: 48px; display: block }</style>${icon}`,
);
const png = await page.screenshot({ omitBackground: true });
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(1, 4);
head.writeUInt8(48, 6);
head.writeUInt8(48, 7);
head.writeUInt16LE(1, 10);
head.writeUInt16LE(32, 12);
head.writeUInt32LE(png.length, 14);
head.writeUInt32LE(head.length, 18);
await writeFile('public/favicon.ico', Buffer.concat([head, png]));
await browser.close();
