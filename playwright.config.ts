import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright configuration for Keystone Admin UI E2E tests.
 * Tests run against the already-running instance at http://localhost:3014.
 */
export default defineConfig({
  testDir: './rq6-agent',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false, // serial by default to share auth state
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: 'list',

  use: {
    baseURL: 'http://localhost:3014',
    trace: 'on-first-retry',
    headless: true,
  },

  projects: [
    // Auth setup project – runs first, creates admin user if needed and saves session
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
    },

    // Tests that do NOT require authentication (init redirect, sign-in form)
    {
      name: 'no-auth',
      use: { ...devices['Desktop Chrome'] },
      testMatch: /\/(init|signin)\.spec\.ts$/,
    },

    // Tests that DO require authentication
    {
      name: 'authenticated',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'rq6-agent/.auth/user.json',
      },
      testIgnore: /\/(init|signin|auth\.setup)\.ts$/,
      dependencies: ['setup'],
    },
  ],
})
