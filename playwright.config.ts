import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

const admin = process.env.PLAYWRIGHT_ADMIN === 'true'
const testDataDir = admin ? mkdtempSync(join(tmpdir(), 'sweet-lana-playwright-')) : undefined
if (testDataDir) process.once('exit', () => rmSync(testDataDir, { recursive: true, force: true }))

export default defineConfig({
  testMatch: admin ? '**/admin.spec.ts' : '**/*.spec.ts',
  testIgnore: admin ? [] : ['**/admin.spec.ts'],
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'mobile-chrome',
      use: {
        ...devices['Pixel 7'],
      },
    },
    {
      name: 'desktop-chrome',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
  webServer: {
    command: 'npm run start -- -H 127.0.0.1',
    url: 'http://127.0.0.1:3000/lv',
    reuseExistingServer: !process.env.CI && !admin,
    timeout: 120_000,
    env: {
      ...process.env,
      ADMIN_DATA_DIR: testDataDir || '',
      REVIEWS_DATA_DIR: testDataDir || '',
      ENABLE_ADMIN: admin ? 'true' : 'false',
      ADMIN_USERNAME: admin ? 'ci-admin' : '',
      ADMIN_PASSWORD: admin ? 'ci-only-password-not-for-production' : '',
      ENABLE_PUBLIC_GALLERY: 'false',
      ENABLE_BOOKING_API: 'false',
      NEXT_PUBLIC_BASE_URL: 'http://127.0.0.1:3000',
    },
  },
})
