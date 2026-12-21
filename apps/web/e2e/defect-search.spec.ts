import { test, expect } from '@playwright/test'

const defects = [
  { id: 'DEF-1', title: 'Checkout fails on save', description: 'x' },
  { id: 'DEF-2', title: 'Login error', description: 'y' },
]

test('search narrows the defect list as the user types and can be cleared', async ({ page }) => {
  await page.route(/\/api\/defects(\?.*)?$/, (route) => {
    const q = (new URL(route.request().url()).searchParams.get('q') ?? '').toLowerCase()
    return route.fulfill({ json: defects.filter((d) => d.title.toLowerCase().includes(q)) })
  })
  await page.goto('/defects')
  await expect(page.getByText('Login error')).toBeVisible()

  const box = page.getByRole('searchbox', { name: 'Search defects' })
  await box.fill('Checkout fails on save')
  await expect(page.getByText('Checkout fails on save')).toBeVisible()
  await expect(page.getByText('Login error')).toBeHidden()

  await box.fill('zzz-no-match')
  await expect(page.getByText(/No defects match/)).toBeVisible()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(box).toHaveValue('')
  await expect(page.getByText('Login error')).toBeVisible()
})
