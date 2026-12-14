import { test, expect } from '@playwright/test'

// Needs the HR Payroll API on 127.0.0.1:3000 (the dev/preview proxy target for /api).
test('filter Sights and add an activity to Day 2', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Lisbon and Porto' })).toBeVisible()

  await page.getByRole('button', { name: 'Sights' }).click()
  await expect(page.getByText('2 activities')).toBeVisible()

  await page.getByRole('button', { name: 'Add activity' }).click()
  await page.getByLabel('Activity name').fill('Tram 28')
  await page.getByLabel('Day').selectOption({ label: 'Day 2' })
  await page.getByRole('dialog').getByRole('button', { name: 'Add activity' }).click()
  await expect(page.getByText('Activity added to Day 2')).toBeVisible()
})
