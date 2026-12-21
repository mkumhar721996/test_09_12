import { test, expect, type Page } from '@playwright/test'

const defect = {
  id: 'DEF-1',
  title: 'Login fails',
  description: 'Cannot sign in',
  severity: null,
  priority: null,
  project: 'Payroll',
  component: null,
  attachments: [],
  reporter: 'Amara Okafor',
  reportedAt: '2026-12-11',
  version: 1,
}

async function mockApi(page: Page, status = 200) {
  await page.route('**/api/defects/session', (route) => route.fulfill({ json: { role: 'qa_tester' } }))
  await page.route('**/api/defects/*/attachments', (route) =>
    route.fulfill({ json: { items: [], usedBytes: 0, limitBytes: 52428800 } }),
  )
  await page.route('**/api/defects/DEF-1', (route) => route.fulfill({ status, json: status === 200 ? defect : {} }))
}

test('shows a defect with Not set placeholders and its attachments on one page', async ({ page }) => {
  await mockApi(page)
  await page.goto('/defects/DEF-1')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Login fails')
  await expect(page.getByText('Not set').first()).toBeVisible()
  await expect(page.getByText('No attachments')).toBeVisible()
})

test('shows not-found for an unknown defect', async ({ page }) => {
  await page.route('**/api/defects/session', (route) => route.fulfill({ json: { role: 'qa_tester' } }))
  await page.route('**/api/defects/none', (route) => route.fulfill({ status: 404, json: {} }))
  await page.goto('/defects/none')
  await expect(page.getByText('Defect not found')).toBeVisible()
})

test('opens edit mode from the /edit address', async ({ page }) => {
  await mockApi(page)
  await page.goto('/defects/DEF-1/edit')
  await expect(page.getByLabel('Title')).toHaveValue('Login fails')
})
