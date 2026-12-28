import { defineConfig } from '@playwright/test';

const API_PORT = 4100;
const WEB_PORT = 3100;
export const ADMIN_PASSWORD = 'e2e-only-admin-pass';
export const API_URL = `http://localhost:${API_PORT}`;
const WEB_URL = `http://localhost:${WEB_PORT}`;

/** Production builds of both apps against a real, separate database. Needs `npm run infra:up`. */
export default defineConfig({
  testDir: './e2e',
  workers: 2,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: WEB_URL,
    // Edge ships with Windows. Elsewhere run `npx playwright install chromium` first.
    channel: process.env.PW_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : undefined),
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'npm run build -w @campus/api && npm run start:deployed -w @campus/api',
      url: `${API_URL}/api/health`,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
      env: {
        NODE_ENV: 'production',
        PORT: String(API_PORT),
        DATABASE_URL: process.env.E2E_DATABASE_URL ?? 'postgresql://campus:campus_local_only@localhost:5433/campus_e2e',
        REDIS_URL: process.env.E2E_REDIS_URL ?? 'redis://localhost:6380/2',
        JWT_SECRET: 'e2e-only-secret-that-is-long-enough-to-pass',
        CORS_ORIGINS: WEB_URL,
        LOG_LEVEL: 'warn',
        ADMIN_USERNAME: 'e2e-admin',
        ADMIN_PASSWORD,
      },
    },
    {
      command: `npm run build -w @campus/web && npm run start -w @campus/web -- -p ${WEB_PORT}`,
      url: `${WEB_URL}/api/health`,
      timeout: 300_000,
      reuseExistingServer: !process.env.CI,
      env: {
        NEXT_DIST_DIR: '.next-e2e',
        SKIP_BUILD_CHECKS: '1',
        API_BASE_URL: API_URL,
        NEXT_PUBLIC_API_BASE_URL: API_URL,
        NEXTAUTH_URL: WEB_URL,
        NEXTAUTH_SECRET: 'e2e-only-secret-that-is-long-enough-to-pass',
        LOG_LEVEL: 'warn',
      },
    },
  ],
});
