import { expect, test, type Page } from '@playwright/test';
import { answer, create, device } from './helpers';
import { inspect } from './inspect';

const later = (months: number) => {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date;
};
const over = (page: Page) =>
  page
    .locator('main section, main div')
    .filter({ has: page.getByRole('heading', { name: '終わった日程' }) })
    .last();

test('past schedules move to their own group and can be planned again', async ({
  page,
  browser,
}) => {
  const link = await create(page, '月いちの飲み会');
  const haru = await device(browser, page);
  await answer(haru, link, 'はる', '○○○');
  await page.reload();
  await page.getByRole('button', { name: 'この日に決める' }).first().click();
  await page.getByRole('alertdialog').getByRole('button', { name: '決める', exact: true }).click();
  await expect(page.getByRole('heading', { name: '決まりました' })).toBeVisible();

  await page.goto('/list');
  await expect(page.getByRole('heading', { name: '幹事をしている' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '終わった日程' })).toHaveCount(0);

  await page.clock.setFixedTime(later(3));
  await page.goto('/list');
  await expect(page.getByRole('heading', { name: '終わった日程' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '幹事をしている' })).toHaveCount(0);
  await inspect(page, 'list with past schedules');
  await page.getByRole('button', { name: '「月いちの飲み会」と同じ内容で次を作る' }).click();
  await expect(page.getByRole('heading', { name: 'いつ集まる？' })).toBeVisible();
  await expect(page.getByLabel('イベント名').filter({ visible: true })).toHaveValue(
    '月いちの飲み会',
  );
  await expect(page.getByText('候補の日を選んでください')).toBeVisible();

  // 参加した人には、作り直すボタンを出さない
  await haru.clock.setFixedTime(later(3));
  await haru.goto('/list');
  await expect(over(haru)).toBeVisible();
  await expect(haru.getByRole('button', { name: /次を作る/ })).toHaveCount(0);
});

test('planning again asks before replacing an unfinished schedule', async ({ page }) => {
  const link = await create(page, 'もとの会');
  await page.goto('/');
  const name = page.getByLabel('イベント名').filter({ visible: true });
  await name.fill('作りかけの会');
  const again = async () => {
    await page.goto(link);
    await page.getByRole('button', { name: 'この日程の設定' }).click();
    await page.getByRole('button', { name: /同じ内容で次を作る/ }).click();
    await expect(page.getByText('作りかけの「作りかけの会」は消えます。')).toBeVisible();
  };
  await again();
  await page.getByRole('alertdialog').getByRole('button', { name: 'やめる' }).click();
  await page.goto('/');
  await expect(name).toHaveValue('作りかけの会');
  await again();
  await page.getByRole('alertdialog').getByRole('button', { name: '置き換える' }).click();
  await expect(name).toHaveValue('もとの会');
});
