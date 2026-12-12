import { test as base, expect } from '@playwright/test'
import { preview, type PreviewServer } from 'vite'

const mode = process.env.EDITOR_MODE ?? 'editor-eager'
if (mode !== 'editor-eager' && mode !== 'editor-split') throw Error('Choose an editor mode')
let server: PreviewServer
let origin: string
base.beforeAll(async () => {
  server = await preview({ mode, build: { outDir: `dist/${mode}` }, preview: { host: '127.0.0.1', port: 0, strictPort: true } })
  const address = server.httpServer.address()
  if (!address || typeof address === 'string') throw Error('Missing isolated address')
  origin = `http://127.0.0.1:${address.port}`
})
base.afterAll(async () => { await server?.close() })
const test = base.extend({ baseURL: async ({}, use) => { await use(origin) } })
const endpoint = '/api/bookings/BK-2048'

async function tab(page: import('@playwright/test').Page, name: string, role: 'link' | 'button' | 'textbox' | 'combobox' | 'searchbox' = 'textbox') {
  await page.keyboard.press('Tab')
  await expect(page.getByRole(role, { name, exact: true })).toBeFocused()
}

test('complete local keyboard route: skip, combined search/filter, detail/back, guest edit, offline recovery and reload', async ({ page, context }) => {
  const remote: string[] = []
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin !== origin) { remote.push(route.request().url()); return route.abort() }
    return route.continue()
  })
  await page.goto('/editor-lab/bookings')
  await expect(page.getByRole('heading', { name: 'Choose a test persona' })).toBeFocused()
  await tab(page, 'Continue as Viewer', 'button')
  await tab(page, 'Continue as Editor', 'button')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Bookings', exact: true })).toBeFocused()
  // Shift+Tab from route heading reaches the first document control via shell.
  await page.keyboard.press('Shift+Tab'); await expect(page.getByRole('button', { name: 'Sign out' })).toBeFocused()
  await page.keyboard.press('Shift+Tab'); await expect(page.getByRole('link', { name: 'Booking list' })).toBeFocused()
  await page.keyboard.press('Shift+Tab'); await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()
  const skip = page.getByRole('link', { name: 'Skip to main content' })
  await expect(skip).toBeInViewport()
  expect(await skip.evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe('none')
  await page.keyboard.press('Enter')
  await expect(page.locator('#booking-main')).toBeFocused()
  await tab(page, 'Search bookings', 'searchbox')
  await page.keyboard.type('Maya')
  await expect(page.getByLabel('Search bookings')).toHaveValue('Maya')
  await expect(page).toHaveURL(/q=Maya/)
  await expect(page.getByRole('link', { name: /BK-2049/ })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /BK-2048/ })).toBeVisible()
  await tab(page, 'Status filter', 'combobox')
  await page.keyboard.press('p')
  await expect(page.getByLabel('Status filter')).toHaveValue('pending')
  await expect(page.getByRole('link', { name: /BK-2048/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /BK-2049/ })).toHaveCount(0)
  await tab(page, 'BK-2048 — Maya Chen', 'link')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Booking BK-2048', exact: true })).toBeFocused()
  await page.goBack()
  await expect(page.getByRole("heading", { name: "Bookings", exact: true })).toBeFocused()
  await expect(page.getByLabel('Search bookings')).toHaveValue('Maya')
  await expect(page.getByLabel('Status filter')).toHaveValue('pending')
  await tab(page, 'Search bookings', 'searchbox'); await tab(page, 'Status filter', 'combobox'); await tab(page, 'BK-2048 — Maya Chen', 'link')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Booking BK-2048', exact: true })).toBeFocused()
  await expect(page.getByRole('link', { name: 'Edit booking', exact: true })).toBeVisible()
  await tab(page, 'Edit booking', 'link'); await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Edit booking BK-2048', exact: true })).toBeFocused()
  await expect(page.getByLabel('Guest name')).toBeEnabled()
  await tab(page, 'Guest name'); await page.keyboard.press('Control+a'); await page.keyboard.type('Maya Chen Updated')
  await tab(page, 'Email'); await page.keyboard.press('Control+a'); await page.keyboard.type('maya.updated@example.invalid')
  await tab(page, 'Draft status', 'combobox'); await tab(page, 'Guest notes')
  const notes = 'Arriving after 8 PM. Please hold the room.'
  await page.keyboard.type(notes)
  await tab(page, 'Cancel', 'link')
  await page.keyboard.press('Shift+Tab'); await expect(page.getByLabel('Guest notes')).toBeFocused()
  await tab(page, 'Cancel', 'link'); await tab(page, 'Save booking', 'button')
  await context.setOffline(true)
  try {
    const failed = page.waitForEvent('requestfailed', { predicate: r => r.method() === 'PATCH' })
    await page.keyboard.press('Enter'); await failed
    await expect(page.getByRole('alert')).toContainText('Could not confirm')
    await expect(page.getByRole('button', { name: 'Save booking', exact: true })).toBeDisabled()
    await expect(page.getByLabel('Guest name')).toHaveValue('Maya Chen Updated')
    await expect(page.getByLabel('Email')).toHaveValue('maya.updated@example.invalid')
    await expect(page.getByLabel('Guest notes')).toHaveValue(notes)
    await expect(page.getByText('Booking saved.', { exact: false })).toHaveCount(0)
    await page.keyboard.press('Shift+Tab'); await expect(page.getByRole('link', { name: 'Cancel', exact: true })).toBeFocused()
    await tab(page, 'Read latest version', 'button')
  } finally { await context.setOffline(false) }
  await page.keyboard.press('Enter')
  await expect(page.getByText('Now editing version 7. Review your retained draft.')).toBeVisible()
  await expect(page.getByText('Saved email: maya@example.invalid', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Email')).toHaveValue('maya.updated@example.invalid')
  await page.keyboard.press('Shift+Tab'); await expect(page.getByRole('button', { name: 'Save booking', exact: true })).toBeFocused()
  const response = page.waitForResponse(r => r.request().method() === 'PATCH')
  await page.keyboard.press('Enter'); expect((await response).status()).toBe(200)
  await expect(page.getByText('Booking saved. Version 8.')).toBeVisible()
  expect(await (await page.request.get(endpoint)).json()).toMatchObject({ guestName: 'Maya Chen Updated', email: 'maya.updated@example.invalid', notes, version: 8 })
  await page.reload()
  await expect(page.getByLabel('Guest name')).toHaveValue('Maya Chen Updated')
  await expect(page.getByLabel('Email')).toHaveValue('maya.updated@example.invalid')
  await expect(page.getByLabel('Guest notes')).toHaveValue(notes)
  expect(remote).toEqual([])
})

test('optional fields preserve old writes; invalid guest/email and stale writes are atomic no-change', async ({ page }) => {
  await page.goto('/editor-lab/bookings/BK-2048/edit')
  await page.getByRole('button', { name: 'Continue as Editor' }).click()
  const patch = (body: object) => page.evaluate(async body => {
    const r = await fetch('/api/bookings/BK-2048', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return r.status
  }, body)
  expect(await patch({ status: 'confirmed', version: 7 })).toBe(200)
  const before = await (await page.request.get(endpoint)).json()
  expect(before).toMatchObject({ guestName: 'Maya Chen', email: 'maya@example.invalid' })
  for (const fields of [{ guestName: '' }, { guestName: ' ' }, { email: '' }, { email: 'invalid' }, { guestName: 'x'.repeat(101) }, { email: 42 }]) {
    expect(await patch({ status: 'cancelled', version: 8, ...fields })).toBe(422)
    expect(await (await page.request.get(endpoint)).json()).toEqual(before)
  }
  expect(await patch({ status: 'cancelled', version: 7, guestName: 'New', email: 'new@example.invalid' })).toBe(409)
  expect(await (await page.request.get(endpoint)).json()).toEqual(before)
  await page.reload()
  await expect(page.getByLabel('Guest name')).toBeEnabled()
  await page.getByLabel('Guest name').fill('')
  let writes = 0
  page.on('request', r => { if (r.method() === 'PATCH') writes++ })
  await page.getByRole('button', { name: 'Save booking', exact: true }).click()
  expect(await page.getByLabel('Guest name').evaluate(el => (el as HTMLInputElement).validity.valueMissing)).toBe(true)
  expect(writes).toBe(0)
  await page.getByLabel('Guest name').fill('Unsaved name')
  await page.getByRole('link', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Booking BK-2048', exact: true })).toBeFocused()
  expect(await (await page.request.get(endpoint)).json()).toEqual(before)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('button', { name: 'Continue as Viewer' }).click()
  expect(await patch({ status: 'confirmed', version: 7, guestName: 'Denied' })).toBe(403)
  expect(await (await page.request.get(endpoint)).json()).toMatchObject({ guestName: 'Maya Chen', version: 7 })
})
