/**
 * hidori の印。「日」の字・カレンダー・ほほえみを1つの形にしたもの。
 * とじ穴が目、区切りの線がほほえみになる。
 *
 * 寸法は、100 の正方形から黄金比（φ = 1.618…）で割り出す。
 *   印の一辺 61.8 = 100/φ ／ 目の間 23.6 = 61.8/φ² ／ 目の半径とすきま 5.57 = 61.8/φ⁵
 *   ほほえみの円の半径 50 = 61.8×φ/2 ／ 角丸 19.1 = 61.8/2÷φ
 */
export const mark = {
  viewBox: '19.1 19.1 61.8 61.8',
  /** 角をわずかに丸めるため、同じ色の線を重ねる */
  edge: 3.2,
  top: 'M20.7 45.65V38.2a17.5 17.5 0 0 1 17.5-17.5H61.8a17.5 17.5 0 0 1 17.5 17.5V45.65A45.61 45.61 0 0 1 20.7 45.65Z',
  bottom:
    'M20.7 56.51A54.39 54.39 0 0 0 79.3 56.51V61.8a17.5 17.5 0 0 1-17.5 17.5H38.2a17.5 17.5 0 0 1-17.5-17.5Z',
  /** 見つからないとき。口の向きだけを変える */
  topSad:
    'M20.7 58.35V38.2a17.5 17.5 0 0 1 17.5-17.5H61.8a17.5 17.5 0 0 1 17.5 17.5V58.35A54.39 54.39 0 0 0 20.7 58.35Z',
  bottomSad:
    'M20.7 69.21A45.61 45.61 0 0 1 79.3 69.21A17.5 17.5 0 0 1 61.8 79.3H38.2A17.5 17.5 0 0 1 20.7 69.21Z',
  eyes: { x: [38.2, 61.8], y: 39.12, r: 5.57 },
} as const;

/** 画像（アイコン・共有の画像・ストア）に使う SVG。scale は印の大きさの倍率 */
export function iconSvg({
  ground,
  ink,
  radius = 0,
  scale = 1,
}: {
  ground: string;
  ink: string;
  radius?: number;
  scale?: number;
}): string {
  const eyes = mark.eyes.x
    .map((x) => `<circle cx="${x}" cy="${mark.eyes.y}" r="${mark.eyes.r}" fill="${ground}"/>`)
    .join('');
  const place =
    scale === 1
      ? ''
      : ` transform="translate(${50 - 50 * scale} ${50 - 50 * scale}) scale(${scale})"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${radius}" fill="${ground}"/><g${place}><path d="${mark.top}${mark.bottom}" fill="${ink}" stroke="${ink}" stroke-width="${mark.edge}" stroke-linejoin="round"/>${eyes}</g></svg>`;
}
