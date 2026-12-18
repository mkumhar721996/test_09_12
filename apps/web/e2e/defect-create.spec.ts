import { test, expect } from '@playwright/test'

test('reports a defect and opens it again', async ({ page }) => {
  const stored = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Payslip total wrong',
    description: 'Tax total shows last month',
    severity: 'Major',
    priority: 'High',
    project: 'Payroll',
    component: 'Payslips',
    attachments: [],
  }
  await page.route('**/api/defects/options', (route) =>
    route.fulfill({ json: { projects: [{ name: 'Payroll', components: ['Payslips'] }] } }),
  )
  await page.route('**/api/defects/' + stored.id, (route) => route.fulfill({ json: stored }))
  await page.route('**/api/defects', (route) => route.fulfill({ status: 201, json: stored }))

  await page.goto('/defects/new')
  await page.getByLabel(/^Title/).fill(stored.title)
  await page.getByLabel(/^Description/).fill(stored.description)
  await page.getByLabel(/^Project \/ component/).selectOption({ label: 'Payslips' })
  await page.getByLabel('Severity').selectOption('Major')
  await page.getByLabel('Priority').selectOption('High')
  await page.getByRole('button', { name: 'Create defect' }).click()

  await expect(page.getByRole('heading', { level: 1, name: /Payslip total wrong/ })).toBeVisible()
  await expect(page.getByText('Major')).toBeVisible()
  await expect(page.getByText('High')).toBeVisible()
})
