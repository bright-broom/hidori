import { expect, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';

/** 来月の候補を3日選んで日程を作り、参加者用のリンクを返す */
export async function create(
  page: Page,
  title = 'チーム新年会',
  days = [8, 9, 16],
): Promise<string> {
  await page.goto('/');
  await page.getByLabel('イベント名').filter({ visible: true }).fill(title);
  await page.getByRole('button', { name: '次の月' }).click();
  for (const day of days)
    await page
      .getByRole('button', { name: new RegExp(`^\\d+/${day}（`) })
      .first()
      .click();
  await page.getByRole('button', { name: 'リンクを送る' }).click();
  await expect(page.getByRole('heading', { name: 'まだ回答がありません' })).toBeVisible();
  return page.url();
}
export async function answer(page: Page, link: string, name: string, marks: string): Promise<void> {
  await page.goto(link);
  await page.getByLabel('名前').fill(name);
  await mark(page, marks);
  await page.getByRole('button', { name: '回答を送る' }).click();
  await expect(page.getByRole('heading', { name: '送りました' })).toBeVisible();
}
/** '○△×' の順に、上から答える */
export async function mark(page: Page, marks: string): Promise<void> {
  const labels: Record<string, string> = { '○': '行ける', '△': 'たぶん', '×': '行けない' };
  for (const [index, value] of [...marks].entries())
    await page
      .locator('main li')
      .nth(index)
      .getByRole('button', { name: labels[value], exact: false })
      .filter({ hasText: '' })
      .and(page.locator(`[aria-label$=" ${labels[value]}"]`))
      .click();
}
/** 別の人の端末 */
export async function device(
  browser: Browser,
  page: Page,
  options: BrowserContextOptions = {},
): Promise<Page> {
  const context = await browser.newContext({
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    viewport: page.viewportSize(),
    ...options,
  });
  return context.newPage();
}
