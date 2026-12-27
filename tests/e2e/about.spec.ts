import { expect, test } from '@playwright/test';
import { answer, create, device } from './helpers';
import { inspect } from './inspect';

test('the sample ranks dates and encrypts the answer for real', async ({ page }) => {
  await page.goto('/about');
  const sample = page.getByRole('group', { name: '回答の見本' });
  const result = sample.locator('[aria-live]');
  await expect(result).toContainText('5/14');
  const sealed = page.getByTestId('sealed');
  await expect(sealed).toHaveText(/^[\w-]{40,}$/);
  const before = await sealed.textContent();
  await sample.locator('[aria-label*="5/14"][aria-label$=" 行けない"]').click();
  await sample.locator('[aria-label*="5/15"][aria-label$=" 行ける"]').click();
  await expect(result).toContainText('5/15');
  await expect(result).toContainText('3人中2人');
  await expect(sealed).not.toHaveText(before!);
  await inspect(page, 'about');
  await page.getByRole('link', { name: '日程を作る' }).first().click();
  await expect(page.getByRole('heading', { name: 'いつ集まる？' })).toBeVisible();
});
test('the English introduction has no Japanese and fits the screen', async ({ page }) => {
  await page.goto('/en/about');
  await expect(page.getByTestId('sealed')).toHaveText(/./);
  expect(await page.locator('body').innerText()).not.toMatch(/[ぁ-んァ-ヶ一-龠]/);
  await inspect(page, 'about in English');
});
test('someone who received a link can find out what hidori is, and come back', async ({
  page,
  browser,
}) => {
  const link = await create(page);
  const guest = await device(browser, page);
  await answer(guest, link, 'はる', '○○○');
  await guest.getByRole('button', { name: 'みんなの回答を見る' }).click();
  await guest.getByRole('link', { name: 'hidori について' }).click();
  await expect(guest.getByRole('heading', { level: 1 })).toContainText('集まる日が');
  await guest.goBack();
  await expect(guest.getByRole('heading', { name: 'みんなの回答' })).toBeVisible();
});
