import { expect, test } from '@playwright/test';
import { answer, copied, create, device, mark } from './helpers';

test('from choosing dates to the decision, across three devices', async ({ page, browser }) => {
  const link = await create(page);
  const [haru, riku] = [await device(browser, page), await device(browser, page)];
  await haru.goto(link);
  await expect(haru.getByRole('button', { name: '回答を送る' })).toBeDisabled();
  await haru.getByLabel('名前').fill('はる');
  await expect(haru.getByText('あと3件答えると送れます')).toBeVisible();
  await answer(haru, link, 'はる', '○×△');
  await answer(riku, link, 'りく', '×△○');
  // 参加者には、決める操作も「外せない人」も見えない
  await riku.getByRole('button', { name: 'みんなの回答を見る' }).click();
  await expect(
    riku.getByText('2人が', { exact: false }).or(riku.getByText('2人中1人')),
  ).toBeVisible();
  await expect(riku.getByRole('button', { name: 'この日に決める' })).toHaveCount(0);

  await page.reload();
  await expect(page.getByText('いちばん集まれる日')).toBeVisible();
  await page.getByRole('button', { name: 'この日に決める' }).first().click();
  await expect(page.getByRole('alertdialog')).toContainText('この日に決めますか？');
  await page.getByRole('alertdialog').getByRole('button', { name: '決める' }).click();
  await expect(page.getByRole('heading', { name: '決まりました' })).toBeVisible();
  await expect(page.getByText('19:00 – 21:00').filter({ visible: true })).toBeVisible();

  await haru.goto(link);
  await expect(haru.getByRole('heading', { name: '決まりました' })).toBeVisible();

  // 日程一覧の大きなカードは、どこを押しても開く
  await page.goto('/list');
  await page.getByText('次の集まり').click({ force: true });
  await expect(page.getByRole('heading', { name: '決まりました' })).toBeVisible();
  await expect(haru.getByRole('button', { name: '決定を取り消す' })).toHaveCount(0);
  const download = haru.waitForEvent('download');
  await haru.getByRole('button', { name: 'iPhone' }).click();
  expect((await download).suggestedFilename()).toBe('hidori.ics');

  await page.getByRole('button', { name: '決定を取り消す' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '決定を取り消す' }).click();
  await expect(page.getByText('いちばん集まれる日')).toBeVisible();
});

test('the server never receives readable text or the key', async ({ page, browser, request }) => {
  const sent: string[] = [];
  const watch = (target: typeof page) =>
    target.on('request', (item) =>
      sent.push(`${item.url()} ${JSON.stringify(item.headers())} ${item.postData() ?? ''}`),
    );
  watch(page);
  const link = await create(page, 'ひみつの会');
  const guest = await device(browser, page);
  watch(guest);
  await answer(guest, link, 'さくらだ', '○○○');
  const { pathname, hash } = new URL(link);
  const stored = await (await request.get(`/api/events/${pathname.split('/').pop()}`)).text();
  for (const secret of ['ひみつの会', 'さくらだ', hash.slice(1), '2027-']) {
    expect(
      sent.filter((item) => item.includes(secret) || item.includes(encodeURIComponent(secret))),
    ).toEqual([]);
    expect(stored).not.toContain(secret);
  }
});

test('answers sent at the same moment are both kept', async ({ page, browser }) => {
  const link = await create(page);
  const people = await Promise.all(
    ['あおい', 'はる', 'りく', 'ゆい'].map(async (name) => {
      const guest = await device(browser, page);
      await guest.goto(link);
      await guest.getByLabel('名前').fill(name);
      await mark(guest, '○○○');
      return guest;
    }),
  );
  await Promise.all(
    people.map((guest) => guest.getByRole('button', { name: '回答を送る' }).click()),
  );
  for (const guest of people)
    await expect(guest.getByRole('heading', { name: '送りました' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('4人中4人')).toBeVisible();
});

test('input survives a failed send, and a lost reply does not answer twice', async ({
  page,
  browser,
}) => {
  const link = await create(page);
  const guest = await device(browser, page);
  await guest.goto(link);
  await guest.getByLabel('名前').fill('はる');
  await mark(guest, '○△×');
  await guest.route('**/answers/**', (route) => route.abort());
  await guest.getByRole('button', { name: '回答を送る' }).click();
  await expect(guest.getByRole('alert').filter({ hasText: '送れませんでした' })).toBeVisible();
  await guest.reload();
  await expect(guest.getByLabel('名前')).toHaveValue('はる');
  // サーバーには届いたのに、返事だけが失われた場合
  await guest.unroute('**/answers/**');
  await guest.route('**/answers/**', async (route) => {
    await route.fetch();
    await route.abort();
  });
  await guest.getByRole('button', { name: '回答を送る' }).click();
  await expect(guest.getByText('送れませんでした')).toBeVisible();
  await guest.unroute('**/answers/**');
  await guest.getByRole('button', { name: 'もう一度送る' }).click();
  await expect(guest.getByRole('heading', { name: '送りました' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('1人中1人')).toBeVisible();
});

test('people edit only their own answer, and the organizer can mark who must attend', async ({
  page,
  browser,
  request,
}) => {
  const link = await create(page);
  const guest = await device(browser, page);
  await answer(guest, link, 'はる', '×○○');
  await answer(await device(browser, page), link, 'りく', '○×○');
  const id = new URL(link).pathname.split('/').pop();
  const { answers } = await (await request.get(`/api/events/${id}`)).json();
  const data = 'A'.repeat(40);
  for (const token of ['', 'B'.repeat(22)]) {
    const headers = { 'x-token': token };
    expect(
      (
        await request.put(`/api/events/${id}/answers/${answers[0].id}`, { data: { data }, headers })
      ).status(),
    ).toBe(403);
    expect((await request.delete(`/api/events/${id}`, { headers })).status()).toBe(403);
    expect(
      (
        await request.put(`/api/events/${id}`, {
          data: { data, rev: 1, closed: true, deadlineAt: null },
          headers,
        })
      ).status(),
    ).toBe(403);
  }
  await guest.getByRole('button', { name: '直す' }).click();
  await mark(guest, '○');
  await guest.getByRole('button', { name: '回答を保存する' }).click();
  await expect(guest.getByRole('heading', { name: '送りました' })).toBeVisible();

  await page.reload();
  await expect(page.getByText('いちばん集まれる日')).toBeVisible();
  const people = page.getByRole('button', { name: /^回答した人/ });
  if (await people.isVisible()) await people.click();
  await page.getByRole('button', { name: 'りくさんを外せない人にする' }).click();
  await expect(page.getByRole('button', { name: 'りくさんを外せない人にする' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  // 付けた直後に画面を離れても、残っている
  await page.reload();
  await expect(async () => {
    await page.goto(link);
    await page.reload();
    await expect(page.getByText('外せない人', { exact: true })).toBeVisible({ timeout: 2000 });
  }).toPass();
  await guest.goto(link);
  await expect(guest.getByText('みんなの回答').first()).toBeVisible();
  await expect(guest.getByText('外せない人')).toHaveCount(0);
});

test('changing the options warns first, then asks people again', async ({ page, browser }) => {
  const link = await create(page);
  const guest = await device(browser, page);
  await answer(guest, link, 'はる', '○○○');
  await page.reload();
  await page.getByRole('button', { name: 'この日程の設定' }).click();
  await page.getByRole('button', { name: /候補を直す/ }).click();
  await page
    .getByRole('button', { name: /^\d+\/9（/ })
    .first()
    .click();
  await page
    .getByRole('button', { name: /^\d+\/23（/ })
    .first()
    .click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'もう1人が回答しています' }),
  ).toContainText('未回答');
  await page.getByRole('button', { name: '保存する' }).click();
  await expect(page.getByText('いちばん集まれる日')).toBeVisible();
  await guest.goto(link);
  await expect(guest.getByText('候補が増えました')).toBeVisible();
  await expect(guest.getByText('あと1件答えると送れます')).toBeVisible();
});

test('the organizer link works on another device and leaves the address bar', async ({
  page,
  browser,
}) => {
  const link = await create(page);
  await page.getByRole('button', { name: 'この日程の設定' }).click();
  const adminLink = await copied(page, '幹事用リンクをコピー');
  expect(adminLink.startsWith(link)).toBe(true);
  const other = await device(browser, page);
  await other.goto(adminLink);
  await expect(other.getByRole('button', { name: 'この日程の設定' })).toBeVisible();
  expect(other.url()).toBe(link);

  await other.getByRole('button', { name: 'この日程の設定' }).click();
  await other.getByRole('button', { name: /この日程を消す/ }).click();
  await other.getByRole('alertdialog').getByRole('button', { name: '消す' }).click();
  await expect(other.getByRole('heading', { name: '日程一覧' })).toBeVisible();
  await page.goto(link);
  await page.reload();
  await expect(page.getByText('この日程は見つかりませんでした。')).toBeVisible();
});

test('a cut link explains what is missing', async ({ page, browser }) => {
  const link = await create(page);
  const guest = await device(browser, page);
  await guest.goto(link.split('#')[0]);
  await expect(guest.getByRole('heading', { name: 'リンクを開けません' })).toBeVisible();
  await guest.goto('about:blank');
  await guest.goto(link.slice(0, -4));
  await expect(guest.getByText('#から後ろがない')).toBeVisible();
});

test('answers close after the deadline', async ({ page, browser }) => {
  const link = await create(page);
  const guest = await device(browser, page);
  await guest.goto(link);
  await guest.route(/\/api\/events\/[\w-]+$/, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), closed: true } });
  });
  await guest.reload();
  await expect(guest.getByRole('heading', { name: '受付は終わりました' })).toBeVisible();
});

test('the list shows schedules from this device', async ({ page, browser }) => {
  const link = await create(page, '京都旅行');
  await answer(await device(browser, page), link, 'はる', '○○○');
  await page.goto('/list');
  await expect(page.getByText('1人が回答')).toBeVisible();
  await page.getByRole('button', { name: '京都旅行' }).click();
  await expect(page.getByText('いちばん集まれる日')).toBeVisible();
});

test('the draft and the Back button keep work', async ({ page, browser }) => {
  await page.goto('/');
  await page.getByLabel('イベント名').filter({ visible: true }).fill('下書き');
  await page.reload();
  await expect(page.getByLabel('イベント名').filter({ visible: true })).toHaveValue('下書き');
  const link = await create(page);
  const guest = await device(browser, page);
  await answer(guest, link, 'はる', '○○○');
  await guest.getByRole('button', { name: 'みんなの回答を見る' }).click();
  await expect(guest.getByRole('heading', { name: 'みんなの回答' })).toBeVisible();
  await guest.goBack();
  await expect(guest.getByRole('heading', { name: '送りました' })).toBeVisible();
});

test('an edit from an old screen does not overwrite a newer one', async ({ page, browser }) => {
  const link = await create(page);
  await page.getByRole('button', { name: 'この日程の設定' }).click();
  const other = await device(browser, page);
  await other.goto(await copied(page, '幹事用リンクをコピー'));
  const rename = async (target: typeof page, title: string) => {
    await target.getByLabel('イベント名').fill(title);
    await target.getByRole('button', { name: '保存する' }).click();
  };
  await page.getByRole('button', { name: /イベント名・期限・メモを直す/ }).click();
  await other.getByRole('button', { name: 'この日程の設定' }).click();
  await other.getByRole('button', { name: /イベント名・期限・メモを直す/ }).click();
  await rename(other, '先に直した名前');
  await expect(other.getByRole('heading', { name: 'この日程の設定' })).toBeVisible();
  await rename(page, 'あとから直した名前');
  await expect(page.getByText('別の端末で先に変更されました')).toBeVisible();
  await page.goto(link);
  await page.reload();
  await expect(page.getByText('先に直した名前').filter({ visible: true }).first()).toBeVisible();
});

test('the server refuses answers after the deadline, except from the organizer', async ({
  request,
}) => {
  const id = Math.random().toString(36).slice(2).padEnd(12, 'x').slice(0, 12);
  const admin = { 'x-token': 'A'.repeat(22) };
  const guest = { 'x-token': 'B'.repeat(22) };
  const data = 'C'.repeat(40);
  const event = { data, deadlineAt: Date.now() - 1000 };
  expect((await request.post(`/api/events/${id}`, { data: event, headers: admin })).status()).toBe(
    201,
  );
  const url = `/api/events/${id}/answers/abcdefabcdef`;
  const refused = await request.put(url, { data: { data }, headers: guest });
  expect([refused.status(), (await refused.json()).code]).toEqual([409, 'closed']);
  expect((await request.put(url, { data: { data }, headers: admin })).status()).toBe(201);
});

test('keys survive when the browser clears its storage', async ({ page, browser }) => {
  const link = await create(page);
  const guest = await device(browser, page);
  await answer(guest, link, 'はる', '○×○');
  await page.reload();
  for (const [target, button] of [
    [page, 'この日に決める'],
    [guest, '自分の回答を直す'],
  ] as const) {
    // Safari が、7日使われなかったサイトの保存内容を消した状態
    await target.evaluate(() => localStorage.clear());
    await target.goto('about:blank');
    await target.goto(link);
    await expect(target.getByRole('button', { name: button })).toBeVisible();
  }
  await page.getByRole('button', { name: 'この日に決める' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '決める' }).click();
  await expect(page.getByRole('heading', { name: '決まりました' })).toBeVisible();
  // ほかの人の端末には、どちらの鍵も渡らない
  const stranger = await device(browser, page);
  await stranger.goto(link);
  await expect(stranger.getByRole('heading', { name: '決まりました' })).toBeVisible();
  await expect(stranger.getByRole('button', { name: '決定を取り消す' })).toHaveCount(0);
});

test('a cookie alone cannot change anything, and never holds the reading key', async ({ page }) => {
  const link = await create(page);
  const { pathname, hash } = new URL(link);
  const id = pathname.split('/').pop();
  const cookies = (await page.context().cookies(`${link.split('/e/')[0]}/api/events/${id}`)).filter(
    ({ path }) => path.startsWith('/api/events/'),
  );
  expect(
    cookies.map(({ name, path, httpOnly, sameSite }) => [name, path, httpOnly, sameSite]),
  ).toEqual([['admin', `/api/events/${id}`, true, 'Strict']]);
  expect(cookies[0].value).not.toContain(hash.slice(1));
  const refused = await page.evaluate(
    async (path) => (await fetch(path, { method: 'DELETE' })).status,
    `/api/events/${id}`,
  );
  expect(refused).toBe(403);
});

test('the steps open everyone’s answers, before and after the decision', async ({
  page,
  browser,
}) => {
  const link = await create(page);
  const guest = await device(browser, page);
  await answer(guest, link, 'はる', '○×○');
  await page.reload();
  const step = (name: string) =>
    page.getByRole('list', { name: '進み具合' }).getByRole('button', { name });
  await page.getByRole('button', { name: 'この日程の設定' }).click();
  await step('みんなの回答').click();
  await expect(page.getByText('いちばん集まれる日')).toBeVisible();
  await expect(step('決定')).toHaveCount(0);
  await step('候補日').click();
  await expect(page.getByRole('heading', { name: '候補を直す' })).toBeVisible();
  await step('みんなの回答').click();
  // 1位ではない日に決めても、見返したときに目立つのは決まった日
  await page.getByRole('button', { name: /行けない はる/ }).click();
  await page.getByRole('button', { name: /9（.*に決める$/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '決める' }).click();
  await expect(page.getByRole('heading', { name: '決まりました' })).toBeVisible();
  await step('みんなの回答').click();
  await expect(page.getByText('決まった日', { exact: true })).toBeVisible();
  await expect(page.getByText('1人中0人')).toBeVisible();
  await expect(page.getByRole('button', { name: 'この日に決める' })).toHaveCount(0);
  await step('決定').click();
  await expect(page.getByRole('heading', { name: '決まりました' })).toBeVisible();

  await guest.goto(link);
  await guest.getByRole('button', { name: 'みんなの回答を見る' }).click();
  await expect(guest.getByText('決まった日', { exact: true })).toBeVisible();
  await expect(guest.getByRole('button', { name: '自分の回答を直す' })).toHaveCount(0);
});

test('people can look at the answers before answering, without losing input', async ({
  page,
  browser,
}) => {
  const link = await create(page);
  await answer(await device(browser, page), link, 'はる', '○○○');
  const guest = await device(browser, page);
  await guest.goto(link);
  await guest.getByLabel('名前').fill('りく');
  await guest.getByRole('button', { name: /1人が回答/ }).click();
  await expect(guest.getByRole('heading', { name: 'みんなの回答' })).toBeVisible();
  await guest.getByRole('button', { name: '自分の都合を答える' }).click();
  await expect(guest.getByLabel('名前')).toHaveValue('りく');
});

test('on phones, sending opens the share sheet with the text and the link together', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'スマホだけの動き');
  await page.addInitScript(() => {
    navigator.share = async ({ text } = {}) => {
      const root = document.documentElement;
      if (root.dataset.share === 'cancel') throw new DOMException('', 'AbortError');
      if (root.dataset.share === 'broken') throw new DOMException('', 'NotAllowedError');
      root.dataset.shared = text;
    };
    navigator.clipboard.writeText = async (text) => {
      document.documentElement.dataset.copied = text;
    };
  });
  const link = await create(page);
  const root = page.locator('html');
  const send = page.getByRole('button', { name: '送る', exact: true });
  await send.click();
  await expect(root).toHaveAttribute('data-shared', /チーム新年会の都合を教えてください/);
  expect((await root.getAttribute('data-shared'))!.endsWith(`\n${link}`)).toBe(true);
  // やめたときは何もしない。共有が使えなかったときは、代わりにコピーする
  await root.evaluate((element) => (element.dataset.share = 'cancel'));
  await send.click();
  await expect(root).not.toHaveAttribute('data-copied', /./);
  await root.evaluate((element) => (element.dataset.share = 'broken'));
  await send.click();
  await expect(page.getByText('コピーしました')).toBeVisible();
  expect((await root.getAttribute('data-copied'))!.endsWith(`\n${link}`)).toBe(true);
});

test('inside LINE, the calendar button explains what to do', async ({ page, browser }) => {
  const link = await create(page);
  await answer(await device(browser, page), link, 'はる', '○○○');
  await page.reload();
  await page.getByRole('button', { name: 'この日に決める' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '決める' }).click();
  await expect(page.getByRole('heading', { name: '決まりました' })).toBeVisible();
  const line = await device(browser, page, {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/15.20.0',
  });
  await line.goto(link);
  await line.getByRole('button', { name: 'iPhone' }).click();
  const help = line.getByRole('dialog', { name: 'カレンダーが開かないときは' });
  await expect(help).toBeVisible();
  expect(await copied(line, 'リンクをコピー')).toContain(new URL(link).hash);
});

test('a link shows a picture when it is posted in a chat', async ({ request }) => {
  for (const [path, locale] of [
    ['/', 'ja'],
    ['/e/abcdefabcdef', 'ja'],
    ['/en/e/abcdefabcdef', 'en'],
  ]) {
    const html = await (await request.get(path)).text();
    const image = html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? '';
    expect(image).toMatch(new RegExp(`^https://.+/og-${locale}\\.png$`));
    const picture = await request.get(new URL(image).pathname);
    expect([picture.status(), picture.headers()['content-type']]).toEqual([200, 'image/png']);
  }
});

test('answering twice from another app explains how to edit the first answer', async ({
  page,
  browser,
}) => {
  const link = await create(page);
  await answer(await device(browser, page), link, 'はる', '○○○');
  const again = await device(browser, page);
  await again.goto(link);
  await again.getByLabel('名前').fill('はる');
  await expect(again.getByText('前に自分で答えたなら')).toBeVisible();
});

test('today cannot be picked once every chosen time has passed', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-28T22:15:00+09:00'));
  await page.goto('/');
  const day = page.getByRole('button', { name: /^12\/28（/ }).filter({ visible: true });
  await expect(day).toBeDisabled();
  await page.getByRole('button', { name: '終日' }).filter({ visible: true }).click();
  await day.click();
  // 19:00 は過ぎているので、終日の候補だけが入る
  await expect(page.getByText('候補 1件').filter({ visible: true })).toBeVisible();
});

test('reset deletes what I organize, only unlists the rest, and keeps what could not be deleted', async ({
  page,
  browser,
}) => {
  const mine = await create(page, '自分が幹事');
  const friend = await device(browser, page);
  const theirs = await create(friend, '友だちが幹事');
  await answer(page, theirs, 'はる', '○○○');
  const reset = async () => {
    await page.getByRole('button', { name: 'すべてリセット' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('幹事をしている1件');
    await dialog.getByRole('button', { name: 'リセットする' }).click();
  };
  await page.goto('/list');
  // やめると、何も消えない
  await page.getByRole('button', { name: 'すべてリセット' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('参加している1件');
  await page.getByRole('button', { name: 'やめる' }).click();
  await expect(page.getByRole('button', { name: '自分が幹事' })).toBeVisible();
  // 電波がないときは、幹事の日程だけが残り、もう一度消せる
  await page.route('**/api/**', (route) =>
    route.request().method() === 'DELETE' ? route.abort() : route.continue(),
  );
  await reset();
  await expect(page.getByText('1件を消せませんでした')).toBeVisible();
  await expect(page.getByRole('button', { name: '自分が幹事' })).toBeVisible();
  await expect(page.getByRole('button', { name: '友だちが幹事' })).toHaveCount(0);
  await page.unroute('**/api/**');
  await reset();
  await expect(page.getByRole('heading', { name: 'まだ日程がありません' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'すべてリセット' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'まだ日程がありません' })).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  // 幹事の日程はサーバーからも消え、参加した日程と回答は残る
  await friend.goto(mine);
  await expect(friend.getByText('この日程は見つかりませんでした。')).toBeVisible();
  await friend.goto(theirs);
  await expect(friend.getByText('はる').first()).toBeAttached();
  await expect(friend.getByRole('heading', { name: 'みんなの回答' })).toBeVisible();
});
