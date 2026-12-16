import { test, expect } from '@playwright/test'

test('signed-out visit shows the Sign in screen', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})
