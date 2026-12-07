import { expect, test, type Page } from '@playwright/test'

const endpoint = '/api/bookings/BK-2048'
async function patch(page: Page, version: number, status: string) {
  return page.evaluate(async ({ endpoint, version, status }) => {
    const response = await fetch(endpoint, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version, status }) })
    return response.status
  }, { endpoint, version, status })
}

test('actual local fixture denies anonymous and Viewer writes without changing data', async ({ page }) => {
  await page.goto('/server-state.html')
  await expect(page.getByRole('button', { name: 'Continue as Viewer' })).toBeVisible()
  expect(await patch(page, 7, 'confirmed')).toBe(401)
  await page.getByRole('button', { name: 'Continue as Viewer' }).click()
  await expect(page.getByText('Detail status: pending')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Booking editor' })).toHaveCount(0)
  expect(await patch(page, 7, 'confirmed')).toBe(403)
  const record = await (await page.request.get(endpoint)).json()
  expect(record).toMatchObject({ status: 'pending', version: 7 })
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('region', { name: 'Booking detail' })).toHaveCount(0)
  expect((await page.request.get(endpoint)).status()).toBe(401)
})

test('successful write invalidates filtered list; new session does not inherit cache', async ({ page }) => {
  await page.goto('/server-state.html')
  await page.getByRole('button', { name: 'Continue as Editor' }).click()
  await page.getByLabel('List filter').selectOption('pending')
  await expect(page.getByRole('button', { name: /BK-2048/ })).toBeVisible()
  await page.getByLabel('Draft status').selectOption('confirmed')
  await page.getByRole('button', { name: 'Save booking' }).click()
  await expect(page.getByText('Booking saved. Version 8.')).toBeVisible()
  await expect(page.getByText('Detail status: confirmed')).toBeVisible()
  await expect(page.getByText('No bookings match this filter.')).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('button', { name: 'Continue as Viewer' }).click()
  await expect(page.getByText('Detail status: pending')).toBeVisible()
  await expect(page.getByText('Server version: 7')).toBeVisible()
})

test('conflict rolls back speculation and retains the captured edit version', async ({ page }) => {
  await page.goto('/server-state.html')
  await page.getByRole('button', { name: 'Continue as Editor' }).click()
  await expect(page.getByText('Draft base version 7')).toBeVisible()
  expect(await patch(page, 7, 'confirmed')).toBe(200)
  await page.getByLabel('Draft status').selectOption('cancelled')
  const blocked = page.waitForResponse(r => r.url().endsWith(endpoint) && r.request().method() === 'PATCH')
  await page.getByRole('button', { name: 'Save booking' }).click()
  await expect(page.getByText('Detail status: cancelled')).toBeVisible()
  expect((await blocked).status()).toBe(409)
  await expect(page.getByText('Detail status: confirmed')).toBeVisible()
  await expect(page.getByText('Draft base version 7')).toBeVisible()
  await expect(page.getByLabel('Draft status')).toHaveValue('cancelled')
  await expect(page.getByText(/Version conflict/)).toBeVisible()
  await expect(page.getByText(/Booking saved/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Use latest version' }).click()
  await expect(page.getByText('Draft base version 8')).toBeVisible()
  await page.getByRole('button', { name: 'Save booking' }).click()
  await expect(page.getByText('Booking saved. Version 9.')).toBeVisible()
})

test('intercepted malformed list and failed write are separate from actual server evidence', async ({ page }) => {
  await page.route('**/api/bookings', route => route.fulfill({ json: { bookings: [{ id: 'invalid' }] } }))
  await page.goto('/server-state.html')
  await page.getByRole('button', { name: 'Continue as Editor' }).click()
  await expect(page.getByText('Could not load bookings.')).toBeVisible()
  await page.unroute('**/api/bookings')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('button', { name: /BK-2048/ })).toBeVisible()
  await page.route(`**${endpoint}`, route => route.request().method() === 'PATCH' ? route.abort() : route.continue())
  await page.getByLabel('Draft status').selectOption('cancelled')
  await page.getByRole('button', { name: 'Save booking' }).click()
  await expect(page.getByText(/Could not confirm the save/)).toBeVisible()
  await expect(page.getByText('Detail status: pending')).toBeVisible()
  await expect(page.getByLabel('Draft status')).toHaveValue('cancelled')
})

test('two real simultaneous writes of the same version accept only one', async ({ page }) => {
  await page.goto('/server-state.html')
  await page.getByRole('button', { name: 'Continue as Editor' }).click()
  await expect(page.getByText('Draft base version 7')).toBeVisible()
  const codes = await Promise.all([patch(page, 7, 'confirmed'), patch(page, 7, 'cancelled')])
  expect(codes.sort()).toEqual([200, 409])
  expect((await (await page.request.get(endpoint)).json()).version).toBe(8)
})

test('signing out while a real write is pending cannot repopulate the next account', async ({ page }) => {
  await page.goto('/server-state.html')
  await page.getByRole('button', { name: 'Continue as Editor' }).click()
  await page.getByLabel('Draft status').selectOption('confirmed')
  const started = page.waitForRequest(r => r.method() === 'PATCH' && r.url().endsWith(endpoint))
  const finished = page.waitForResponse(r => r.request().method() === 'PATCH' && r.url().endsWith(endpoint))
  await page.getByRole('button', { name: 'Save booking' }).click()
  await started
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('button', { name: 'Continue as Viewer' }).click()
  expect((await finished).status()).toBe(401)
  await expect(page.getByText('Detail status: pending')).toBeVisible()
  await expect(page.getByText('Server version: 7')).toBeVisible()
  await expect(page.getByText(/Booking saved/)).toHaveCount(0)
})
