import { test, expect } from '@playwright/test'

test('home page shows the Sign in screen', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})
