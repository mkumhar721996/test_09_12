import { test, expect } from '@playwright/test'

const employee = {
  id: 'emp-1',
  name: 'Amara Okafor',
  initials: 'AO',
  employeeId: 'EMP-0412',
  jobTitle: 'Senior accountant',
  employmentType: 'Full-time, permanent',
  department: 'Finance',
  manager: 'Daniel Reyes',
  startDate: '3 Mar 2021',
  location: 'Lagos office',
  contact: {
    workEmail: 'amara.okafor@example.com',
    phone: '+234 802 555 0147',
    personalEmail: 'amara.o@example.org',
    address: '14 Adeola Odeku Street',
  },
}

test('employee views and edits own contact details', async ({ page }) => {
  let current = employee
  await page.route('**/me/employee/contact', async (route) => {
    current = { ...current, contact: { ...current.contact, ...route.request().postDataJSON() } }
    await route.fulfill({ json: current })
  })
  await page.route('**/me/employee', (route) => route.fulfill({ json: current }))

  await page.goto('/me')
  await expect(page.getByText('Senior accountant')).toBeVisible()
  await expect(page.getByText('Full-time, permanent')).toBeVisible()

  await page.getByRole('button', { name: 'Edit contact details' }).click()
  await page.getByLabel('Phone').fill('+234 1')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Contact details saved')).toBeVisible()

  await page.reload()
  await expect(page.getByText('+234 1')).toBeVisible()
  await expect(page.locator('body')).not.toContainText(/salary|bank|tax id/i)
})
