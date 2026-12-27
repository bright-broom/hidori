import { defineConfig } from '@playwright/test';

const external = process.env.PLAYWRIGHT_BASE_URL;
const webkit = process.env.CI ? [phone('mobile-webkit', 'webkit', 390)] : [];
function phone(name: string, browserName: 'chromium' | 'webkit', width: number) {
  return {
    name,
    use: { browserName, viewport: { width, height: 800 }, isMobile: true, hasTouch: true },
  };
}
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: external ?? 'http://127.0.0.1:3200',
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    // 手元に Playwright のブラウザがないときは、入っている Chrome を使う
    launchOptions: { executablePath: process.env.CHROME_PATH },
  },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 1000 } } },
    phone('mobile', 'chromium', 320),
    ...webkit,
  ],
  webServer: external
    ? undefined
    : {
        command: 'pnpm start',
        url: 'http://127.0.0.1:3200',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
