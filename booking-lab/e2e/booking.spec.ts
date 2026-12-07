import { test, expect } from '@playwright/test'

test('foundation preserves three original bookings and status labels', async ({ page }) => {
  await page.goto('/foundation.html')
  await expect(page.getByRole('heading', { name: 'Booking dashboard' })).toBeVisible()
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(4)
  for (const guest of ['Avery Chen', 'Jordan Rivera', 'Sam Taylor']) {
    await expect(page.getByRole('cell', { name: guest, exact: true })).toBeVisible()
  }
  for (const status of ['Pending', 'Confirmed', 'Cancelled']) {
    await expect(page.getByRole('cell', { name: status, exact: true })).toBeVisible()
  }
})

test('contract starter and corrected discriminated union render different states', async ({ page }) => {
  await page.goto('/challenge.html')
  await expect(page.getByText('BK-105 — Sam: Pending')).toBeVisible()
  await page.goto('/challenge.html?solution=1')
  await expect(page.getByText('BK-105 — Sam: Cancelled: Guest requested cancellation')).toBeVisible()
})

test('state filters combine and reducer supports back, confirm, reset and Escape', async ({ page }) => {
  await page.goto('/state.html')
  await expect(page.getByText('Showing 4 of 4 bookings.')).toBeVisible()
  await page.getByLabel('Search bookings').fill('LEO')
  await expect(page.getByText('Showing 1 of 4 bookings.')).toBeVisible()
  await page.getByLabel('Status', { exact: true }).selectOption('confirmed')
  await expect(page.getByText('No bookings match these filters.')).toBeVisible()
  await page.getByLabel('Search bookings').fill('')
  await expect(page.getByText('Showing 2 of 4 bookings.')).toBeVisible()
  await page.getByRole('button', { name: 'Choose booking B-101 for Ada May' }).click()
  await page.getByRole('button', { name: 'Flag for review', exact: true }).click()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: 'Email guest', exact: true }).click()
  await page.getByRole('button', { name: 'Confirm choice' }).click()
  await expect(page.getByText('Choice ready: Ada May (B-101) — Email guest.')).toBeVisible()
  await page.getByRole('button', { name: 'Start again' }).click()
  await page.getByRole('button', { name: 'Choose booking B-101 for Ada May' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByText('Choose a booking to begin.')).toBeVisible()
})

test('routing keeps search context, supports deep refresh and focuses headings', async ({ page }) => {
  await page.goto('/bookings')
  await expect(page.getByRole('heading', { name: 'Bookings', exact: true })).toBeFocused()
  await page.getByLabel('Search guests').fill('Avery')
  await page.getByRole('link', { name: 'Booking BK-101: Avery Chen' }).click()
  await expect(page).toHaveURL(/\/bookings\/BK-101\?q=Avery$/)
  await expect(page.getByRole('heading', { name: 'Booking BK-101', exact: true })).toBeFocused()
  await page.reload()
  await expect(page.getByText('Avery Chen', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Back to bookings' }).click()
  await expect(page.getByLabel('Search guests')).toHaveValue('Avery')
  await expect(page.getByRole('link', { name: /^Booking BK-/ })).toHaveCount(1)
  await page.goto('/bookings/missing')
  await expect(page.getByRole('heading', { name: 'Booking not found' })).toBeFocused()
  await page.goto('/not-a-route')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeFocused()
})

test('routing narrow viewport and keyboard navigation', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/bookings')
  await page.getByLabel('Search guests').focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Booking BK-101: Avery Chen' })).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('invalid and rejected forms preserve draft and do not update saved version', async ({ page }) => {
  await page.goto('/forms.html')
  const saved = page.getByRole('region', { name: 'Saved record' })
  const before = await saved.textContent()
  await page.getByLabel('Guests', { exact: true }).fill('0')
  await page.getByRole('button', { name: 'Save booking' }).click()
  await expect(page.getByText('Enter a whole number from 1 to 6.')).toBeVisible()
  await expect(saved).toHaveText(before)
  await page.getByLabel('Guests', { exact: true }).fill('5')
  await page.getByRole('button', { name: 'Save booking' }).click()
  await expect(page.getByRole('status')).toHaveText('Saving booking...')
  await expect(page.getByRole('button', { name: 'Save booking' })).toBeDisabled()
  await expect(page.getByText('A-101 allows at most 4 guests.')).toBeVisible()
  await expect(page.getByLabel('Guests', { exact: true })).toHaveValue('5')
  await expect(saved).toHaveText(before)
  await page.getByLabel('Room', { exact: true }).selectOption('B-204')
  await page.getByRole('button', { name: 'Save booking' }).click()
  await expect(page.getByText('B-204 is unavailable for those dates.')).toBeVisible()
  await expect(page.getByLabel('Room', { exact: true })).toHaveValue('B-204')
  await expect(saved).toHaveText(before)
})

test('accepted form updates saved values and increments version only once', async ({ page }) => {
  await page.goto('/forms.html')
  await page.getByLabel('Guests', { exact: true }).fill('3')
  await page.getByRole('button', { name: 'Save booking' }).click()
  await expect(page.getByRole('status')).toHaveText('Booking saved. Version 8.')
  await expect(page.getByRole('region', { name: 'Saved record' })).toContainText('3 guests, room A-101')
})
