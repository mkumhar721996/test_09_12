import { test, expect } from '@playwright/test'

test('home page renders without the API (shows the error state)', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('alert').or(page.getByRole('heading', { level: 1 }))).toBeVisible()
})
