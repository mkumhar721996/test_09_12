import { test, expect } from '@playwright/test'

test('shows a defect with Not set placeholders', async ({ page }) => {
  await page.route('**/api/defects/*', (route) =>
    route.fulfill({
      json: {
        id: 'DEF-1',
        title: 'Login fails',
        description: 'Cannot sign in',
        severity: null,
        priority: null,
        project: 'Payroll',
        component: null,
        attachments: [],
      },
    }),
  )
  await page.goto('/defects/DEF-1')
  await expect(page.getByRole('heading', { level: 1, name: /Login fails/ })).toBeVisible()
  await expect(page.getByText('Not set').first()).toBeVisible()
  await expect(page.getByText('No attachments')).toBeVisible()
})

test('shows not-found for an unknown defect', async ({ page }) => {
  await page.route('**/api/defects/*', (route) => route.fulfill({ status: 404, json: {} }))
  await page.goto('/defects/none')
  await expect(page.getByText('Defect not found')).toBeVisible()
})
