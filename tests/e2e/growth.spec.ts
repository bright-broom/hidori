import { expect, test } from '@playwright/test';
import { inspect } from './inspect';
import { answer, copied, create, device, mark } from './helpers';

test('a typed event name survives the shortcuts', async ({ page }) => {
  await page.goto('/');
  const name = page.getByLabel('イベント名').filter({ visible: true });
  await page.getByRole('button', { name: '旅行' }).filter({ visible: true }).click();
  await page.getByRole('button', { name: 'ごはん' }).filter({ visible: true }).click();
  await expect(name).toHaveValue('ごはん');
  await name.fill('大学の友だちと新年会');
  await expect(page.getByRole('button', { name: '旅行' }).filter({ visible: true })).toBeDisabled();
});

test('comments reach everyone, and people who answered can start their own', async ({
  page,
  browser,
}) => {
  const link = await create(page);
  const haru = await device(browser, page);
  await haru.goto(link);
  await haru.getByLabel('名前').fill('はる');
  await mark(haru, '○○○');
  await haru.getByLabel('コメント').fill('20時からなら確実');
  await haru.getByRole('button', { name: '回答を送る' }).click();
  await expect(haru.getByRole('heading', { name: 'あなたも日程を作れます' })).toBeVisible();

  const riku = await device(browser, page);
  await answer(riku, link, 'りく', '○△×');
  await riku.getByRole('button', { name: 'みんなの回答を見る' }).click();
  await expect(riku.getByText('20時からなら確実')).toBeVisible();
  await riku.goto(link);
  await riku.getByRole('button', { name: '自分の回答を直す' }).click();

  await page.reload();
  await page.getByRole('button', { name: 'この日に決める' }).first().click();
  await page.getByRole('alertdialog').getByRole('button', { name: '決める', exact: true }).click();
  await expect(page.getByRole('heading', { name: '決まりました' })).toBeVisible();
  await expect(page.getByText('20時からなら確実')).toBeVisible();

  await haru.goto(link);
  await haru.reload();
  await haru.getByRole('link', { name: '日程を作る' }).click();
  await expect(haru.getByRole('heading', { name: 'いつ集まる？' })).toBeVisible();
});

test('one press creates the schedule and opens the share sheet with the link', async ({ page }) => {
  await page.addInitScript(() => {
    const plain = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      query === '(pointer: coarse)' ? ({ matches: true } as MediaQueryList) : plain(query);
    Object.defineProperty(navigator, 'share', {
      value: async ({ text }: { text: string }) => window.sessionStorage.setItem('shared', text),
    });
  });
  const link = await create(page);
  const shared = await page.evaluate(() => window.sessionStorage.getItem('shared'));
  expect(shared).toContain('チーム新年会の都合を教えてください。');
  expect(shared).toContain(link);
});

test('each occasion page starts a schedule with its name and time', async ({ page }) => {
  for (const [path, name, time] of [
    ['drinks', '飲み会', '19:00'],
    ['reunion', '同窓会', '18:00'],
    ['club', '練習', '13:00'],
  ]) {
    await page.goto(`/for/${path}`);
    await inspect(page, path);
    await page.getByRole('link', { name: 'この内容で始める' }).first().click();
    await expect(page.getByLabel('イベント名').filter({ visible: true })).toHaveValue(name);
    await expect(page.getByRole('button', { name: time, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page).toHaveURL(/\/$/);
  }
  const typed = page.getByLabel('イベント名').filter({ visible: true });
  await typed.fill('作りかけの会');
  await page.goto('/?for=drinks');
  await expect(typed).toHaveValue('作りかけの会');
});
test('the English occasion pages have no Japanese, and messages can be copied', async ({
  page,
}) => {
  for (const path of ['drinks', 'reunion', 'club']) {
    await page.goto(`/en/for/${path}`);
    await inspect(page, `${path} in English`);
    expect(await page.locator('body').innerText()).not.toMatch(/[ぁ-んァ-ヶ一-龠]/);
  }
  await page.goto('/for/drinks');
  expect(await copied(page, '「まだの人への催促」をコピー')).toContain('明日で締め切ります');
});
