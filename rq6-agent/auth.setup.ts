/**
 * Auth setup: ensures the first admin user exists and saves authenticated
 * session state to rq6-agent/.auth/user.json for use by other test projects.
 *
 * Page behaviour after user creation:
 *   /init → server 302 with empty Location → browser stays at /init →
 *           client-side JS detects users exist → client-side redirect to /signin
 *   /signin → 200, shows the sign-in form
 *   / → 302 → /signin (unauthenticated)
 */

import { test as setup, expect } from '@playwright/test'
import path from 'path'

const AUTH_FILE = path.join(__dirname, '.auth/user.json')
const ADMIN_NAME = 'admin'
const ADMIN_PASSWORD = 'Admin1234!'

/**
 * Fill the Keystone password field on the /init page.
 * The field shows a "Set password" button; click it then fill new + confirm.
 */
async function fillInitPasswordField(page: import('@playwright/test').Page, password: string) {
  const setBtn = page.getByRole('button', { name: /^set password$/i })
  if (await setBtn.isVisible({ timeout: 2_000 }).catch(() => false)) {
    await setBtn.click()
  }
  const newInput = page.getByPlaceholder('New')
  await newInput.waitFor({ state: 'visible', timeout: 5_000 })
  await newInput.fill(password)

  const confirmInput = page.getByPlaceholder('Confirm')
  await confirmInput.waitFor({ state: 'visible', timeout: 5_000 })
  await confirmInput.fill(password)
}

/**
 * Fill the /signin page password field.
 * Keystar UI PasswordField renders a textbox accessible as "Password".
 * Target via name attribute to avoid ambiguity with label/group matches.
 */
async function fillSigninPasswordField(page: import('@playwright/test').Page, password: string) {
  // The @keystar/ui PasswordField input carries name="password"
  const pwdInput = page.locator('input[name="password"]')
  await pwdInput.waitFor({ state: 'visible', timeout: 5_000 })
  await pwdInput.fill(password)
}

setup('create admin user and authenticate', async ({ page }) => {
  // ── Step 1: Navigate to /init and wait to see what renders ──────────────
  //
  // After init, the server returns 302 with empty Location → browser stays at
  // /init → client-side React detects users → client-side redirects to /signin.
  // We use Promise.race to detect which page actually renders.

  await page.goto('/init')

  const isInitPage = await Promise.race([
    // Init form still needed (no users yet)
    page
      .getByRole('heading', { name: /create your first user/i })
      .waitFor({ state: 'visible', timeout: 10_000 })
      .then(() => true),

    // User already exists – client-side redirect to /signin
    page.waitForURL('**/signin', { timeout: 10_000 }).then(() => false),
  ]).catch(() => false)

  if (isInitPage) {
    // ── Create the first admin user ────────────────────────────────────────
    await page.getByLabel('Name').fill(ADMIN_NAME)
    await fillInitPasswordField(page, ADMIN_PASSWORD)
    await page.getByRole('button', { name: /get started/i }).click()

    // Wait for navigation away from /init
    await page.waitForURL(url => !url.href.includes('/init'), { timeout: 20_000 })

    // If already on the dashboard (auto-authenticated after init), save & exit
    if (!page.url().includes('/signin')) {
      await page.context().storageState({ path: AUTH_FILE })
      return
    }
  }

  // ── Step 2: Sign in ──────────────────────────────────────────────────────
  await page.goto('/signin')
  await page.waitForURL('**/signin', { timeout: 15_000 })
  await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible()

  await page.getByLabel('Name').fill(ADMIN_NAME)
  await fillSigninPasswordField(page, ADMIN_PASSWORD)
  await page.getByRole('button', { name: /^sign in$/i }).click()

  // Wait until redirected away from /signin
  await page.waitForURL(url => !url.href.includes('/signin'), { timeout: 15_000 })

  // Save authenticated session
  await page.context().storageState({ path: AUTH_FILE })
})
