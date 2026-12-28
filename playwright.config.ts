import { defineConfig } from '@playwright/test';

const external = process.env.PLAYWRIGHT_BASE_URL;
// 手元に Playwright の Chromium がないときは、入っている Chrome を使う
const chrome = { executablePath: process.env.CHROME_PATH };
function phone(name: string, browserName: 'chromium' | 'webkit', width: number) {
  return {
    name,
    use: {
      browserName,
      viewport: { width, height: 800 },
      isMobile: true,
      hasTouch: true,
      launchOptions: browserName === 'chromium' ? chrome : {},
    },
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
    // オフライン対応を通すと、通信の失敗を試すテストが効かないことがある。app.spec.ts だけで使う
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        browserName: 'chromium',
        viewport: { width: 1440, height: 1000 },
        launchOptions: chrome,
      },
    },
    phone('mobile', 'chromium', 320),
    // iPhone の Safari と同じ描画エンジン
    phone('iphone', 'webkit', 390),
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
