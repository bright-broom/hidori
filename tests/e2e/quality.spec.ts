import { expect, test, type Page } from '@playwright/test';
import { answer, create, device } from './helpers';
import { inspect } from './inspect';

test('every main screen passes layout and accessibility checks', async ({ page, browser }) => {
  test.slow();
  await page.goto('/');
  await inspect(page, 'create');
  await page.getByRole('button', { name: /期限・メモなど/ }).click();
  await inspect(page, 'options');
  const link = await create(page, '営業部・開発部 合同新年会 2027');
  await inspect(page, 'empty');
  const guest = await device(browser, page);
  await guest.goto(link);
  await inspect(guest, 'answer');
  await answer(guest, link, 'さくらだ まさひろ', '○△×');
  await inspect(guest, 'sent');
  await guest.getByRole('button', { name: 'みんなの回答を見る' }).click();
  await inspect(guest, 'guest result');
  await page.reload();
  await expect(page.getByText('いちばん集まれる日')).toBeVisible();
  await page.locator('[aria-expanded]').first().click();
  await inspect(page, 'result');
  for (const view of ['people', 'settings', 'slots', 'details']) {
    await page.goto(link.replace('#', `?v=${view}#`));
    await inspect(page, view);
  }
  await page.goto(link.replace('#', '?v=result#'));
  await page.getByRole('button', { name: 'この日に決める' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '決める' }).click();
  await expect(page.getByRole('heading', { name: '決まりました' })).toBeVisible();
  await inspect(page, 'decided');
  await page
    .getByRole('list', { name: '進み具合' })
    .getByRole('button', { name: 'みんなの回答' })
    .click();
  await inspect(page, 'result after the decision');
  await guest.goto(link);
  await inspect(guest, 'guest decided');
  await page.goto('/list');
  await inspect(page, 'list');
  await page.goto('/privacy');
  await inspect(page, 'privacy');
});
test('twenty people stay readable', async ({ page, browser }) => {
  test.slow();
  const link = await create(page);
  const guest = await device(browser, page);
  const names =
    'あおい はる りく ゆい そう みお れん ひな ゆうと さくら かいと めい たくみ あかり しょうた ことね だいち ももか さくらだまさひろ アレクサンドラ'.split(
      ' ',
    );
  for (const [index, name] of names.entries()) {
    await answer(guest, link, name, '○△×'.slice(index % 3) + '○△×'.slice(0, index % 3));
    await guest.evaluate(() => localStorage.clear());
    await guest.context().clearCookies();
  }
  await page.reload();
  await expect(page.getByText('+3')).toBeVisible();
  await page.locator('main ul [aria-expanded]').first().click();
  await inspect(page, 'twenty');
});
test('English covers the whole flow without Japanese text', async ({ page, browser }) => {
  await page.goto('/en');
  await page.getByLabel('Event name').filter({ visible: true }).fill('Team dinner');
  await page.getByRole('button', { name: 'Next month' }).click();
  for (const day of [8, 9])
    await page
      .getByRole('button', { name: new RegExp(`, \\w+ ${day}$`) })
      .first()
      .click();
  const japanese = async (target: Page, name: string) => {
    await expect(target.locator('main h1')).toBeVisible();
    expect(await target.locator('body').innerText(), name).not.toMatch(/[ぁ-んァ-ヶ一-龠]/);
    await inspect(target, name);
  };
  await japanese(page, 'create');
  await page.getByRole('button', { name: /^(?:Send the link|Create schedule)$/ }).click();
  await expect(page.getByRole('heading', { name: 'No answers yet' })).toBeVisible();
  await japanese(page, 'empty');
  const guest = await device(browser, page, { locale: 'en-US', timezoneId: 'America/New_York' });
  await guest.goto(page.url());
  await expect(guest.getByText('Times are in Asia/Tokyo.')).toBeVisible();
  await expect(guest.getByText('Your time:').first()).toContainText('05:00');
  await japanese(guest, 'answer');
  await guest.getByLabel('Your name').fill('Alex');
  await guest.getByRole('button', { name: 'Mark all as yes' }).click();
  await guest.getByRole('button', { name: 'Send answer' }).click();
  await expect(guest.getByRole('heading', { name: 'Sent' })).toBeVisible();
  await japanese(guest, 'sent');
});
