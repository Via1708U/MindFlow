/**
 * Playwright UI 自动化配置（T6）。
 * 三服务编排：mock 上游(9991) → relay(8787, 指向 mock + 占位密钥) → Vite(5173)。
 * 全程走 mock，不消耗真实密钥、不触碰 server/relay/.env 中的真实凭据。
 */
import { defineConfig, devices } from '@playwright/test';

const EVIDENCE_DATE = new Date().toISOString().slice(0, 10); // YYYY-MM-DD（UTC，与证据目录约定一致）

export default defineConfig({
  testDir: './tests/ui',
  testMatch: '**/*.spec.ts',
  fullyParallel: false, // 共享 mock 请求日志与会话，串行更稳定
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chrome', // 用本机 Chrome，无需 npx playwright install
    headless: true,
    viewport: { width: 420, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'off', // 截图由各用例显式调用，存到证据目录
    actionTimeout: 10_000,
  },
  projects: [
    { name: 'chromium-chrome', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: [
    {
      command: 'node tests/ui/mock-upstream.mjs',
      port: 9991,
      reuseExistingServer: false,
      timeout: 20_000,
      stdout: 'pipe',
    },
    {
      // env 覆盖 .env：relay 的 loadEnv 不覆盖已存在的 process.env 键
      command: 'node server/relay/index.mjs',
      port: 8787,
      reuseExistingServer: false,
      timeout: 20_000,
      env: {
        AI_BASE_URL: 'http://localhost:9991/chat',
        AI_API_KEY: 'mock-key-for-e2e',
        AI_MODEL: 'doubao-seed-character-260628',
        RELAY_PORT: '8787',
      },
    },
    {
      command: 'npm run dev',
      port: 5173,
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
});

export { EVIDENCE_DATE };
