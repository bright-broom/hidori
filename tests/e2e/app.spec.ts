import { expect, test } from '@playwright/test';
import { answer, create, device } from './helpers';

test.use({ serviceWorkers: 'allow' });

test('a schedule opened before can be reached offline, and nothing secret is stored', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'オフラインの切り替えは Chromium だけで確かめる');
  const link = await create(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.goto('/list');
  await expect(page.getByRole('button', { name: 'チーム新年会' })).toBeVisible();
  await page.context().setOffline(true);
  await page.goto('/list');
  await expect(page.getByRole('button', { name: 'チーム新年会' })).toBeVisible();
  await page.goto(link);
  await expect(page.getByRole('heading', { name: '日程を開けませんでした' })).toBeVisible();
  const keys = await page.evaluate(async () => {
    const cache = await caches.open((await caches.keys())[0]);
    return (await cache.keys()).map(({ url }) => url);
  });
  const { pathname, hash } = new URL(link);
  for (const secret of [hash.slice(1), pathname.split('/').pop()!, '/api/'])
    expect(keys.filter((url) => url.includes(secret))).toEqual([]);
});

test('only the apps may call the API from another origin', async ({ request }) => {
  const path = '/api/events/abcdefabcdef';
  const allowed = async (origin: string, method: string) =>
    (await request.fetch(path, { method, headers: { origin } })).headers()[
      'access-control-allow-origin'
    ];
  for (const origin of ['capacitor://localhost', 'https://localhost'])
    for (const method of ['OPTIONS', 'GET', 'DELETE'])
      expect(await allowed(origin, method)).toBe(origin);
  expect(await allowed('https://example.com', 'GET')).toBeUndefined();
  expect(await allowed('https://example.com', 'OPTIONS')).toBeUndefined();
});

test('an installed web app opens in the language of the device, then in the chosen one', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ locale: 'en-US', baseURL });
  await context.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      query === '(display-mode: standalone)'
        ? ({ matches: true } as MediaQueryList)
        : original(query);
  });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page).toHaveURL(/\/en\/?$/);
  await page.getByRole('button', { name: /^Language/ }).click();
  await page.getByRole('dialog').getByText('日本語').click();
  await expect(page.getByRole('heading', { name: 'いつ集まる？' })).toBeVisible();
  // 閉じて開き直す
  await page.close();
  const again = await context.newPage();
  await again.goto('/');
  await expect(again.getByRole('heading', { name: 'いつ集まる？' })).toBeVisible();
  await again.waitForTimeout(500);
  expect(new URL(again.url()).pathname).toBe('/');
  await context.close();
});

test.describe('inside the app', () => {
  // Web の CSP は配信側のヘッダーで付くので、アプリの中には無い
  test.use({ bypassCSP: true, serviceWorkers: 'block' });
  test('links point to the website and the device calendar opens', async ({ page, browser }) => {
    const link = await create(page);
    await answer(await device(browser, page), link, 'はる', '○○○');
    // アプリは公開先の API を呼ぶ。テストでは手元のサーバーへつなぎ替え、公開先には触れない
    await page.route('https://hidori.bright-broom.com/api/**', async (route) => {
      const url = new URL(link);
      const { pathname } = new URL(route.request().url());
      const response = await route.fetch({ url: `${url.origin}${pathname}` });
      await route.fulfill({
        response,
        headers: {
          ...response.headers(),
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': '*',
        },
      });
    });
    // アプリの中だと判断させ、端末の機能に渡す内容を受け取る
    await page.addInitScript(() => {
      const calls: unknown[] = [];
      const reply = { url: '', keys: [], value: null, display: 'granted' };
      const headers = {
        App: ['addListener', 'getLaunchUrl'],
        Calendar: ['add'],
        Haptics: ['notification'],
        LocalNotifications: ['addListener', 'requestPermissions', 'schedule', 'cancel'],
        Preferences: ['set', 'remove', 'keys', 'get'],
        Review: ['ask'],
        Share: ['share'],
        StatusBar: ['setStyle'],
      };
      Object.assign(window, {
        calls,
        webkit: { messageHandlers: { bridge: { postMessage: () => undefined } } },
        Capacitor: {
          isNativePlatform: () => true,
          PluginHeaders: Object.entries(headers).map(([name, methods]) => ({
            name,
            methods: methods.map((method) => ({
              name: method,
              rtype: method === 'addListener' ? 'callback' : 'promise',
            })),
          })),
          nativePromise: async (...call: unknown[]) => (calls.push(call), reply),
          nativeCallback: () => '1',
        },
      });
    });
    await page.reload();
    await page.getByRole('button', { name: '送る', exact: true }).click();
    await page.getByRole('button', { name: '締め切りの前日に知らせる' }).click();
    await expect(page.getByText(/19:00 に知らせます/)).toBeVisible();
    await page.getByRole('button', { name: 'この日に決める' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '決める' }).click();
    await page.getByRole('button', { name: 'この端末' }).click();
    const find = async (name: string, method: string) =>
      page.evaluate(
        ([plugin, action]) =>
          (window as unknown as { calls: [string, string, Record<string, unknown>][] }).calls.find(
            (call) => call[0] === plugin && call[1] === action,
          )?.[2],
        [name, method],
      );
    await page.getByRole('button', { name: '送る', exact: true }).click();
    const names = () =>
      page.evaluate(() =>
        (window as unknown as { calls: [string, string][] }).calls.map((call) =>
          call.slice(0, 2).join('.'),
        ),
      );
    await expect.poll(async () => (await names()).includes('Review.ask')).toBe(true);
    const { notifications } = (await find('LocalNotifications', 'schedule')) as {
      notifications: { id: number; title: string }[];
    };
    expect(notifications[0].title).toBe('「チーム新年会」の回答は、明日が締め切りです');
    // 決めたら、締め切りの知らせは取り消す
    await expect
      .poll(async () =>
        (await names()).filter((name) => name.startsWith('LocalNotifications')).at(-1),
      )
      .toBe('LocalNotifications.cancel');
    await expect.poll(() => find('Calendar', 'add')).toMatchObject({ title: 'チーム新年会' });
    const event = (await find('Calendar', 'add')) as { start: number; end: number };
    expect(new Date(event.start).toISOString().slice(11, 16)).toBe('10:00');
    expect(event.end - event.start).toBe(7_200_000);
    const { text } = (await find('Share', 'share')) as { text: string };
    const { pathname, hash } = new URL(link);
    expect(text.split('\n').pop()).toBe(`https://hidori.bright-broom.com${pathname}${hash}`);
    expect(JSON.stringify(await find('Preferences', 'set'))).toContain('hidori:');
  });
});
