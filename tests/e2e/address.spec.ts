import { expect, test, type Page } from '@playwright/test';
import { create, device } from './helpers';

const OLD = 'https://hidori.brightbroom.dpdns.org';
const NEW = 'https://hidori.bright-broom.com';
test.use({ serviceWorkers: 'block' });

/** 新旧の公開先を、どちらも手元のサーバーにつなぐ。本物の公開先には触れない */
async function both(page: Page, local: string) {
  await page.route(/^https:\/\/hidori\./, async (route) => {
    const { pathname, search } = new URL(route.request().url());
    try {
      await route.fulfill({ response: await route.fetch({ url: `${local}${pathname}${search}` }) });
    } catch {
      /* 次のページへ移ると、途中の読み込みは打ち切られる。ページが出たかは、各テストが確かめる */
    }
  });
}

test('the old address sends newcomers to the same page on the new one', async ({
  page,
  baseURL,
}) => {
  await both(page, baseURL!);
  await page.goto(`${OLD}/en/for/drinks`);
  await expect(page).toHaveURL(`${NEW}/en/for/drinks`);
  await page.goto(`${OLD}/privacy#contact`);
  await expect(page).toHaveURL(`${NEW}/privacy#contact`);
});
test('schedules made at the old address stay there, with the right to decide', async ({
  page,
  browser,
  baseURL,
}) => {
  const { pathname, hash } = new URL(await create(page));
  const saved = await page.evaluate(() => JSON.stringify(window.localStorage));
  await both(page, baseURL!);
  // 受け取っただけの人も、前のリンクをそのまま開ける
  const guest = await device(browser, page);
  await both(guest, baseURL!);
  await guest.goto(`${OLD}${pathname}${hash}`);
  await expect(guest.getByLabel('名前')).toBeVisible();
  await expect(guest).toHaveURL(new RegExp(`^${OLD}`));
  await page.goto(`${OLD}${pathname}${hash}`);
  await page.evaluate((text) => {
    for (const [name, value] of Object.entries(JSON.parse(text) as Record<string, string>))
      window.localStorage.setItem(name, value);
  }, saved);
  await page.goto(`${OLD}/list`);
  await expect(page.getByText('チーム新年会').first()).toBeVisible();
  await page.goto(`${OLD}/`);
  await expect(page.getByRole('heading', { name: 'いつ集まる？' })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(`${OLD}/`);
});
