import { test, expect } from '@playwright/test'

test('View SIP detail opens the SIP detail screen', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'View SIP detail' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'SIP detail' })).toBeVisible()
})

test('dashboard shows the heading, ten rows and the selected change', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Stock market dashboard' })).toBeVisible()
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(11)
  await page.getByRole('row', { name: /TSLA/ }).click()
  await expect(page.locator('.badge', { hasText: '−2.1%' })).toBeVisible()
})
