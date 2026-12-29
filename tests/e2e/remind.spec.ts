import { expect, test } from '@playwright/test';
import { answer, copied, create, device } from './helpers';
import { inspect } from './inspect';

test('the organizer sees how many are missing and can remind them', async ({ page, browser }) => {
  const link = await create(page);
  await answer(await device(browser, page), link, 'はる', '○○○');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'まだの人に声をかける' })).toBeVisible();
  expect(await copied(page, '催促の文をコピー')).toMatch(/チーム新年会の回答は、.+\n.+\nhttp.+#/);

  await page.getByRole('button', { name: '人数を入れて、あと何人か見る' }).click();
  // 全角で入れても、数字だけを受け取る
  await page.getByLabel('答えてもらう人数').fill('２人');
  await expect(page.getByLabel('答えてもらう人数')).toHaveValue('2');
  await page.getByRole('button', { name: '保存' }).click();
  await page.goto(link);
  await expect(page.getByText('2人中1人が回答')).toBeVisible();
  await expect(page.getByText('あと1人', { exact: true })).toBeVisible();
  // コピーの知らせが消えていく途中では文字の濃さを測れないので、先に調べる
  await inspect(page, 'reminder');
  expect(await copied(page, '催促の文をコピー')).toContain('あと1人の回答を待っています。');
  await page.goto('/list');
  await expect(page.getByText(/2人中1人が回答/)).toBeVisible();

  const riku = await device(browser, page);
  await answer(riku, link, 'りく', '○△×');
  await riku.getByRole('button', { name: 'みんなの回答を見る' }).click();
  await expect(riku.getByRole('heading', { name: 'みんなの回答' })).toBeVisible();
  // 催促は幹事だけに見せる
  await expect(riku.getByText('まだの人に声をかける')).toHaveCount(0);
  await expect(riku.getByText('全員の回答がそろいました')).toHaveCount(0);
  await page.goto(link);
  await expect(page.getByRole('heading', { name: '全員の回答がそろいました' })).toBeVisible();
  await expect(page.getByRole('button', { name: '催促の文をコピー' })).toHaveCount(0);
});

test('after the deadline, extending comes before reminding', async ({ page, browser }) => {
  const link = await create(page);
  await answer(await device(browser, page), link, 'はる', '○○○');
  // 締め切ったかどうかはサーバーが答えるので、その返事だけを変える
  await page.route('**/api/events/*', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const response = await route.fetch();
    return route.fulfill({ response, json: { ...(await response.json()), closed: true } });
  });
  await page.goto('/list');
  await page.goto(link);
  await expect(page.getByText(/^回答は締め切りました。/)).toBeVisible();
  await expect(page.getByRole('button', { name: '催促の文をコピー' })).toHaveCount(0);
  await page.getByRole('button', { name: '期限を延ばす' }).click();
  await expect(page.locator('#deadline')).toBeVisible();
});
