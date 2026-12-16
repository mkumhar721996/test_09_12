import { test, expect } from '@playwright/test'

test('home page shows the heading', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Projects and components', level: 1 })).toBeVisible()
})
