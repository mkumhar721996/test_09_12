import { test, expect } from '@playwright/test'

test('organizations list opens a detail panel', async ({ page }) => {
  await page.route('**/api/organizations', (route) =>
    route.fulfill({
      json: [
        { id: 'a', name: 'Riverside Community Trust' },
        { id: 'c', name: 'Harbour Lights Foundation' },
      ],
    }),
  )
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Organizations' })).toBeVisible()
  await page.getByRole('button', { name: 'Open details for Riverside Community Trust' }).click()
  await expect(page.getByText('Organization details')).toBeVisible()
})
