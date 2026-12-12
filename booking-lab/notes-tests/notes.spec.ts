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

test('backward-compatible omission, explicit empty, validation and unchanged role/session/version guards', async ({ page }) => {
  await page.goto('/editor-lab/bookings/BK-2048/edit')
  const patch = (body: object) => page.evaluate(async ({ endpoint, body }) => {
    const response = await fetch(endpoint, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    return { status: response.status, body: await response.json() }
  }, { endpoint, body })
  expect((await patch({ status: 'pending', version: 7, notes: 'anonymous' })).status).toBe(401)
  await page.getByRole('button', { name: 'Continue as Viewer' }).click()
  expect((await patch({ status: 'confirmed', version: 7, notes: 'denied' })).status).toBe(403)
  expect(await (await page.request.get(endpoint)).json()).toMatchObject({ status: 'pending', version: 7, notes: null })
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('button', { name: 'Continue as Editor' }).click()
  const saved = await patch({ status: 'pending', version: 7, notes: 'Keep exact text. ' })
  expect(saved).toMatchObject({ status: 200, body: { notes: 'Keep exact text. ', version: 8 } })
  expect(await patch({ status: 'confirmed', version: 8 })).toMatchObject({ status: 200, body: { notes: 'Keep exact text. ', version: 9 } })
  const before = await (await page.request.get(endpoint)).json()
  for (const notes of [null, 42, 'x'.repeat(501)]) {
    expect((await patch({ status: 'cancelled', version: 9, notes })).status).toBe(422)
    expect(await (await page.request.get(endpoint)).json()).toEqual(before)
  }
  expect((await patch({ status: 'cancelled', version: 8, notes: '' })).status).toBe(409)
  expect(await (await page.request.get(endpoint)).json()).toEqual(before)
  expect(await patch({ status: 'confirmed', version: 9, notes: '' })).toMatchObject({ status: 200, body: { notes: '', version: 10 } })
  await page.reload()
  await expect(page.getByLabel('Guest notes')).toHaveValue('')
  // 500 UTF-16 code units can exceed the previous 1KiB body budget in UTF-8.
  expect(await patch({ status: 'confirmed', version: 10, notes: '界'.repeat(500) })).toMatchObject({ status: 200, body: { notes: '界'.repeat(500), version: 11 } })
})

test('keyboard draft survives browser-emulated offline save, fresh read, reconnect save and same-session reload', async ({ page, context }) => {
  await page.goto('/editor-lab/bookings/BK-2048/edit')
  await expect(page.getByRole('heading', { name: 'Choose a test persona' })).toBeFocused()
  // All product controls in this journey are operated by keyboard, not locator clicks/fill.
  await page.keyboard.press('Tab') // Viewer
  await expect(page.getByRole('button', { name: 'Continue as Viewer' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Continue as Editor' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Edit booking BK-2048', exact: true })).toBeFocused()
  await expect(page.getByLabel('Draft status')).toBeEnabled()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Guest name')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Email')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Draft status')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Guest notes')).toBeFocused()
  const draft = 'Arriving after 8 PM. Please hold the room.'
  await page.keyboard.type(draft)
  await context.setOffline(true) // Browser emulation; not a native DevTools action.
  try {
    const failed = page.waitForEvent('requestfailed', { predicate: r => r.method() === 'PATCH' })
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Cancel', exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Save booking', exact: true })).toBeFocused()
    await page.keyboard.press('Enter')
    await failed
    await expect(page.getByRole('alert')).toContainText('Could not confirm')
    await expect(page.getByLabel('Guest notes')).toHaveValue(draft)
    await expect(page.getByText('Booking saved.', { exact: false })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Save booking', exact: true })).toBeDisabled()
    // Re-establish a deterministic keyboard position after native disabled-button blur.
    await page.keyboard.press('Shift+Tab')
    await expect(page.getByRole('link', { name: 'Cancel', exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Read latest version' })).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(page.getByRole('link', { name: 'Cancel', exact: true })).toBeFocused()
  } finally { await context.setOffline(false) }
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Read latest version' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Now editing version 7. Review your retained draft.')).toBeVisible()
  await expect(page.getByTestId('saved-guest-notes')).toHaveText('(none)')
  await expect(page.getByLabel('Guest notes')).toHaveValue(draft)
  // Read-latest button remains focused; move backward to the newly enabled Save.
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Save booking', exact: true })).toBeFocused()
  const saved = page.waitForResponse(r => r.request().method() === 'PATCH')
  await page.keyboard.press('Enter')
  expect((await saved).status()).toBe(200)
  await expect(page.getByText('Booking saved. Version 8.')).toBeVisible()
  await expect(page.getByTestId('saved-guest-notes')).toHaveText(draft)
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(await (await page.request.get(endpoint)).json()).toMatchObject({ notes: draft, version: 8 })
  await page.keyboard.press('Control+r')
  await expect(page.getByText('Draft base version 8')).toBeVisible()
  await expect(page.getByLabel('Guest notes')).toHaveValue(draft)
})

test('unconfirmed write cannot be blindly replayed; read-latest retains notes and reconciles committed response loss', async ({ page }) => {
  await page.goto('/editor-lab/bookings/BK-2048/edit')
  await page.getByRole('button', { name: 'Continue as Editor' }).click()
  await page.getByLabel('Guest notes').fill('retained after lost response')
  let writes = 0
  await page.route('**/api/bookings/BK-2048', async route => {
    if (route.request().method() !== 'PATCH') return route.continue()
    writes++
    const response = await route.fetch() // Execute once, but simulate losing its response to the page.
    expect(response.status()).toBe(200)
    await route.abort('failed')
  })
  await page.getByRole('button', { name: 'Save booking', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Could not confirm')
  await expect(page.getByRole('button', { name: 'Save booking', exact: true })).toBeDisabled()
  await expect(page.getByLabel('Guest notes')).toHaveValue('retained after lost response')
  expect(writes).toBe(1)
  await page.unroute('**/api/bookings/BK-2048')
  await page.route('**/api/bookings/BK-2048', route => route.abort('failed'))
  await page.getByRole('button', { name: 'Read latest version' }).click()
  await expect(page.getByRole('alert')).toContainText('Could not confirm')
  await expect(page.getByRole('button', { name: 'Save booking', exact: true })).toBeDisabled()
  await expect(page.getByLabel('Guest notes')).toHaveValue('retained after lost response')
  await page.unroute('**/api/bookings/BK-2048')
  await page.getByRole('button', { name: 'Read latest version' }).click()
  await expect(page.getByText('Draft base version 8')).toBeVisible()
  await expect(page.getByTestId('saved-guest-notes')).toHaveText('retained after lost response')
  await expect(page.getByLabel('Guest notes')).toHaveValue('retained after lost response')
  expect(await (await page.request.get(endpoint)).json()).toMatchObject({ notes: 'retained after lost response', version: 8 })
})

test('notes confirmation is decoded; invalid or mismatched server notes do not claim success', async ({ page }) => {
  await page.goto('/editor-lab/bookings/BK-2048/edit')
  await page.getByRole('button', { name: 'Continue as Editor' }).click()
  await expect(page.getByText('Draft base version 7')).toBeVisible()
  await page.getByLabel('Guest notes').fill('expected notes')
  await page.route('**/api/bookings/BK-2048', route => route.request().method() === 'PATCH' ? route.fulfill({ json: {
    id: 'BK-2048', guestName: 'Maya Chen', email: 'maya@example.invalid', status: 'pending', version: 8, notes: 'different notes',
  } }) : route.continue())
  await page.getByRole('button', { name: 'Save booking', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Could not confirm')
  await expect(page.getByLabel('Guest notes')).toHaveValue('expected notes')
  await expect(page.getByRole('button', { name: 'Save booking', exact: true })).toBeDisabled()
  // Invalid typed notes are rejected on a fresh decode rather than rendered as a textarea value.
  await page.unroute('**/api/bookings/BK-2048')
  await page.route('**/api/bookings/BK-2048', route => route.fulfill({ json: {
    id: 'BK-2048', guestName: 'Maya Chen', status: 'pending', version: 7, notes: 42,
  } }))
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Could not load booking data')
})
