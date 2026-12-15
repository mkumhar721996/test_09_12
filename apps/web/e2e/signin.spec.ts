import { test, expect } from '@playwright/test'

async function fill(page: import('@playwright/test').Page, password: string) {
  await page.getByLabel('Email').fill('amara.okafor@example.com')
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('masks the password (AC8)', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByLabel('Password')).toHaveAttribute('type', 'password')
})

test('an error then a retry reaches Accounts (AC3, AC4)', async ({ page }) => {
  let calls = 0
  await page.route('**/auth/sign-in', (route) => {
    calls += 1
    return calls === 1
      ? route.fulfill({ status: 401, json: { code: 'invalid_credentials' } })
      : route.fulfill({ status: 200, json: { status: 'signed-in' } })
  })
  await page.goto('/')
  await fill(page, 'wrong')
  await expect(page.getByRole('alert')).toContainText('Email or password is not correct')
  await fill(page, 'right')
  await expect(page.getByRole('heading', { name: 'Accounts' })).toBeVisible()
  expect(page.url()).toContain('/accounts')
})

test('a locked account points to Forgot password (AC7, AC10)', async ({ page }) => {
  await page.route('**/auth/sign-in', (route) => route.fulfill({ status: 423, json: { code: 'locked' } }))
  await page.goto('/')
  await fill(page, 'right')
  await expect(page.getByRole('alert')).toContainText('Forgot password')
  await expect(page.getByRole('heading', { name: 'Accounts' })).toHaveCount(0)
})
