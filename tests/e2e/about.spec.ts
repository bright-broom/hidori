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

test('search engines are told which pages exist, and schedules stay out', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)/g)].map(([, url]) => new URL(url).pathname);
  const pages = ['', '/about', '/privacy', '/for/drinks', '/for/reunion', '/for/club'];
  expect(urls.sort()).toEqual(pages.flatMap((path) => [path || '/', `/en${path}`]).sort());
  expect(await (await request.get('/robots.txt')).text()).toContain('/sitemap.xml');
  for (const path of urls) {
    const page = await request.get(path);
    expect(page.headers()['x-robots-tag']).toBeUndefined();
    const html = await page.text();
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1] ?? '';
    expect(new URL(canonical).pathname).toBe(path);
    expect(html).not.toContain('content="noindex"');
  }
  for (const path of ['/list', '/en/list', '/e/abcdefabcdef'])
    expect(await (await request.get(path)).text()).toContain('content="noindex"');
  const event = await request.get('/e/abcdefabcdef');
  expect(event.headers()['x-robots-tag']).toContain('noindex');
});

test('the contact address can be found from the introduction', async ({ page }) => {
  await page.goto('/about');
  await page.getByRole('link', { name: '問い合わせ' }).click();
  const mail = page.getByRole('link', { name: /@/ });
  await expect(mail).toBeInViewport();
  await expect(mail).toHaveAttribute('href', /^mailto:.+@.+$/);
  await inspect(page, 'privacy');
});

test('the site can be installed as an app', async ({ request }) => {
  for (const [page, path, start] of [
    ['/', '/manifest.webmanifest', '/'],
    ['/en', '/en/manifest.webmanifest', '/en'],
  ]) {
    expect(await (await request.get(page)).text()).toContain(`rel="manifest" href="${path}"`);
    const manifest = await (await request.get(path)).json();
    expect([manifest.name, manifest.start_url, manifest.display]).toEqual([
      'hidori',
      start,
      'standalone',
    ]);
    for (const { src } of manifest.icons) {
      const icon = await request.get(src);
      expect([icon.status(), icon.headers()['content-type']]).toEqual([200, 'image/png']);
    }
  }
  const links = await request.get('/.well-known/apple-app-site-association');
  expect(links.headers()['content-type']).toContain('application/json');
  expect((await links.json()).applinks.details[0].appIDs).toEqual(['4B3XTBAKXR.app.hidori']);
});
