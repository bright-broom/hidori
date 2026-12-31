import { expect, test } from '@playwright/test';
import { answer, copied, create, device, mark } from './helpers';
import { inspect } from './inspect';

test('a time range is offered, answered and added to the calendar', async ({ page, browser }) => {
  await page.goto('/');
  await page.getByLabel('イベント名').filter({ visible: true }).fill('ランチ会');
  await page.getByRole('button', { name: 'ほか', exact: true }).click();
  await page.getByLabel('始まり').fill('11:30');
  await page.getByLabel('終わり（任意）').fill('13:00');
  await inspect(page, 'other times');
  await page.getByRole('button', { name: 'この時刻を足す' }).click();
  await page.getByRole('button', { name: '19:00', exact: true }).click();
  await expect(page.getByRole('button', { name: '11:30〜13:00' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: '次の月' }).click();
  await page.getByRole('button', { name: /^\d+\/9（/ }).click();
  await page.getByRole('button', { name: /^(?:リンクを送る|日程を作る)$/ }).click();
  await expect(page.getByText('すべて11:30〜13:00')).toBeVisible();
  const guest = await device(browser, page);
  await answer(guest, page.url(), 'はる', '○');
  await page.reload();
  await page.getByRole('button', { name: 'この日に決める' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '決める' }).click();
  await expect(page.getByText('11:30 – 13:00')).toBeVisible();
  const google = await page.getByRole('link', { name: 'Google' }).getAttribute('href');
  expect(new URL(google!).searchParams.get('dates')).toMatch(/T023000Z\/\d{8}T040000Z$/);
});

test('several days can be decided, and one of them taken back', async ({ page, browser }) => {
  const link = await create(page, '練習', [8, 9, 16]);
  const guest = await device(browser, page);
  await answer(guest, link, 'りく', '○×○');
  await page.reload();
  await page.getByRole('button', { name: 'この日に決める' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '決める' }).click();
  await page.getByRole('button', { name: 'ほかの日も決める' }).click();
  const last = page.locator('main li').filter({ hasText: /\/16/ });
  await last.getByRole('button').first().click();
  await last.getByRole('button', { name: /も決める$/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '決める' }).click();
  await expect(page.getByText('1人が参加予定')).toHaveCount(2);
  await inspect(page, 'several decided days');
  const message = await copied(page, '連絡文をコピー');
  expect(message).toMatch(/^練習の日が決まりました。\n・\d+\/8（.）.*\n・\d+\/16（.）/);
  await guest.goto(link);
  await expect(guest.getByRole('link', { name: 'Google' })).toHaveCount(2);
  await inspect(guest, 'decided days for a guest');
  await page.getByRole('button', { name: 'ほかの日も決める' }).click();
  await last.getByRole('button').first().click();
  await last.getByRole('button', { name: /を取り消す$/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'この日を取り消す' }).click();
  await expect(page.getByText('ほかに1日')).toHaveCount(0);
  await guest.reload();
  await expect(guest.getByRole('link', { name: 'Google' })).toHaveCount(1);
});

test('answers can be kept between each person and the organizer', async ({ page, browser }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /期限・メモなど/ }).click();
  await page.getByRole('button', { name: '幹事だけに見せる' }).click();
  await inspect(page, 'visibility option');
  await page.getByRole('button', { name: 'これでOK' }).click();
  const link = await create(page, '相談会', [8, 9]);
  const [first, second] = [await device(browser, page), await device(browser, page)];
  await answer(first, link, 'ゆい', '○×');
  await expect(first.getByRole('button', { name: 'みんなの回答を見る' })).toHaveCount(0);
  // 画面で隠すだけでなく、サーバーがほかの人に渡さない
  let received: { answers: unknown[] } | undefined;
  second.on('response', async (response) => {
    if (response.url().includes('/api/events/') && response.request().method() === 'GET')
      received = await response.json().catch(() => received);
  });
  await second.goto(link);
  await expect(second.getByText('あなたの回答は、幹事だけに見えます')).toBeVisible();
  await expect.poll(() => received?.answers).toEqual([]);
  await expect(second.getByText('人が回答')).toHaveCount(0);
  await inspect(second, 'secret answer');
  await second.getByLabel('名前').fill('そら');
  await mark(second, '○○');
  await second.getByRole('button', { name: '回答を送る' }).click();
  await expect(second.getByRole('heading', { name: '送りました' })).toBeVisible();
  // 開き直すと、自分の回答だけが戻る
  await second.goto(`${link.split('#')[0]}?v=result#${link.split('#')[1]}`);
  await expect(second.getByRole('heading', { name: 'そらさんの回答' })).toBeVisible();
  await expect(second.getByText('ゆい')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('2人中2人')).toBeVisible();
  // 見えないと伝えて集めたので、見せる設定には戻せない
  await page.getByRole('button', { name: 'この日程の設定' }).click();
  await page.getByRole('button', { name: new RegExp('イベント名・期限・メモを直す') }).click();
  await expect(page.getByText(/みんなに見せる設定には戻せません/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'みんなに見せる' })).toHaveCount(0);
  await page.getByRole('button', { name: '保存する', exact: true }).click();
  await expect(page.getByRole('heading', { name: '内容を直す' })).toHaveCount(0);
  await second.reload();
  await expect(second.getByText('ゆい')).toHaveCount(0);
});

test('a date can be moved without losing its answers', async ({ page, browser }) => {
  const link = await create(page, '打ち合わせ', [8, 9]);
  await answer(await device(browser, page), link, 'なお', '○×');
  await page.goto(`${link.split('#')[0]}?v=slots#${link.split('#')[1]}`);
  await page.getByRole('button', { name: /\/8（.）.*を変える/ }).click();
  const field = page.getByLabel('日にち');
  await field.fill((await field.inputValue()).replace(/08$/, '15'));
  await page.getByRole('dialog').getByLabel('始まり').fill('20:00');
  await page.getByRole('dialog').getByRole('button', { name: '保存する', exact: true }).click();
  await expect(page.getByText(/\/8（.） 19:00から → \d+\/15（.） 20:00から/)).toBeVisible();
  await inspect(page, 'moved date');
  // 動かしたあとに元の日を選んでも、別の候補として足される
  await page
    .getByRole('button', { name: /^\d+\/8（/ })
    .first()
    .click();
  await page
    .getByRole('button', { name: /^\d+\/8（/ })
    .first()
    .click();
  await page.getByRole('button', { name: '保存する', exact: true }).click();
  await expect(page.getByText('1人中1人')).toBeVisible();
  await expect(page.locator('main').getByText('20:00から').first()).toBeVisible();
});

test('sliding across the calendar picks several dates, and slides them away again', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: '次の月' }).click();
  const day = (date: number) => page.locator(`[data-date$="-${date}"]`).first();
  const slide = async (from: number, to: number) => {
    const [a, b] = [(await day(from).boundingBox())!, (await day(to).boundingBox())!];
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 2 });
    await page.mouse.up();
  };
  // 同じ週に入る3日を選ぶ
  const start = await page.evaluate(() => {
    const days = [...document.querySelectorAll<HTMLElement>('[data-date]')];
    const top = days.find((item) => item.dataset.date!.endsWith('-12'))!;
    const row = days.filter(
      (item) => item.getBoundingClientRect().top === top.getBoundingClientRect().top,
    );
    return Number(row[1].dataset.date!.slice(-2));
  });
  await day(start).scrollIntoViewIfNeeded();
  await slide(start, start + 2);
  for (const date of [start, start + 1, start + 2])
    await expect(day(date)).toHaveAttribute('aria-pressed', 'true');
  await slide(start + 2, start + 1);
  await expect(day(start)).toHaveAttribute('aria-pressed', 'true');
  await expect(day(start + 1)).toHaveAttribute('aria-pressed', 'false');
  await expect(day(start + 2)).toHaveAttribute('aria-pressed', 'false');
});
test('choosing only the good days is enough to answer', async ({ page, browser }) => {
  const link = await create(page);
  const guest = await device(browser, page);
  await guest.goto(link);
  // 名前がまだなら、入れる所へ連れていく
  await guest.getByRole('button', { name: '回答を送る' }).click();
  await expect(guest.getByLabel('名前')).toBeFocused();
  await guest.getByLabel('名前').fill('はる');
  await guest.locator('main li').nth(1).locator('[aria-label$=" 行ける"]').click();
  await guest.getByRole('button', { name: '残り2日は×で送る' }).click();
  await expect(guest.getByRole('heading', { name: '送りました' })).toBeVisible();
  await expect(guest.locator('main li').filter({ hasText: '行けない' })).toHaveCount(2);
});

test('scrolling with a finger on the calendar picks nothing', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '次の月' }).click();
  // 画面を送ると決まる前に、指が隣の週へ届いてしまう場合
  const picked = await page.evaluate(async () => {
    const day = (date: number) => document.querySelector<HTMLElement>(`[data-date$="-${date}"]`)!;
    const point = (item: HTMLElement) => {
      const box = item.getBoundingClientRect();
      return { clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
    };
    day(20).scrollIntoView({ block: 'center' });
    const send = (type: string, at: { clientX: number; clientY: number }) =>
      day(20).dispatchEvent(
        new PointerEvent(type, { ...at, bubbles: true, pointerType: 'touch', button: 0 }),
      );
    const count = () => document.querySelectorAll('[data-date][aria-pressed="true"]').length;
    const rest = () => new Promise((done) => setTimeout(done, 100));
    send('pointerdown', point(day(20)));
    send('pointermove', point(day(13)));
    send('pointercancel', point(day(13)));
    await rest();
    const down = count();
    const next = [19, 21].map(day).find((item) => point(item).clientY === point(day(20)).clientY)!;
    send('pointerdown', point(day(20)));
    send('pointermove', point(next));
    send('pointerup', point(next));
    await rest();
    return { down, across: count() };
  });
  expect(picked).toEqual({ down: 0, across: 2 });
});
