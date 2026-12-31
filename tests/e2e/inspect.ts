import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** 横にはみ出さない・押す場所が44px以上（幅320pxのカレンダーだけは、7列に収めるため幅38px以上）・読み上げと文字の濃さに問題がない */
export async function inspect(page: Page, name: string) {
  await expect(page.locator('main h1')).toBeVisible();
  // ページを移った直後は、題名が遅れて入ることがある
  await expect(page).toHaveTitle(/./);
  // 選んだ日が応える動きの途中では、大きさを測らない
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((item) => item.effect?.getComputedTiming().endTime !== Infinity)
        .map((item) => item.finished),
    ),
  );
  const report = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    small: [...document.querySelectorAll('button, a, input')]
      .map((element) => ({
        element,
        box: element.getBoundingClientRect(),
        text: element.getAttribute('aria-label') ?? element.textContent,
      }))
      .filter(
        ({ element, box, text }) =>
          box.width > 1 &&
          (box.height < 43.5 || box.width < (element.closest('.grid-cols-7') ? 38 : 43.5)) &&
          text !== '本文へ移動' &&
          text !== 'Skip to content',
      )
      .map(({ box, text }) => `${text} ${Math.round(box.width)}x${Math.round(box.height)}`),
  }));
  expect(report.overflow, `${name}: overflow`).toBeLessThanOrEqual(0);
  expect(report.small, `${name}: small targets`).toEqual([]);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map(({ id, nodes }) => `${id} ${nodes[0].html}`),
    name,
  ).toEqual([]);
}
