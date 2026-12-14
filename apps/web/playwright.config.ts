import { defineConfig } from '@playwright/test';
const mvnw = process.platform === 'win32' ? '..\\api\\mvnw.cmd' : '../api/mvnw';
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: `${mvnw} -f ../api/pom.xml -B -ntp spring-boot:run`,
      url: 'http://localhost:8080/api/v1/listings',

      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'pnpm dev',
      url: 'http://127.0.0.1:5173',
      timeout: 30_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
