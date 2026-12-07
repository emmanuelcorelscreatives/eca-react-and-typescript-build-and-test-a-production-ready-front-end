import { test as base, expect } from '@playwright/test'
import { preview, type PreviewServer } from 'vite'
import { readFile } from 'node:fs/promises'

const mode = process.env.EDITOR_MODE ?? 'editor-eager'
const outDir = `dist/${mode}`
const manifest = JSON.parse(await readFile(`${outDir}/.vite/manifest.json`, 'utf8'))
const dynamic = manifest['src/editor-lab/BookingEditPage.tsx']
if (mode === 'editor-split' ? !dynamic?.isDynamicEntry : dynamic !== undefined) throw Error('Incorrect editor chunk manifest')
let server: PreviewServer
let origin: string
base.beforeAll(async () => {
  server = await preview({ mode, build: { outDir }, preview: { host: '127.0.0.1', port: 0, strictPort: true } })
  const address = server.httpServer.address()
  if (!address || typeof address === 'string') throw Error('Missing local preview address')
  origin = `http://127.0.0.1:${address.port}`
})
base.afterAll(async () => { await server?.close() })
const test = base.extend({ baseURL: async ({}, use) => { await use(origin) } })

async function signIn(page: import('@playwright/test').Page, persona = 'Editor') {
  await page.getByRole('button', { name: `Continue as ${persona}` }).click()
  await expect(page.getByText(`Signed in as ${persona.toLowerCase()} (local persona).`)).toBeVisible()
}
async function openEdit(page: import('@playwright/test').Page) {
  await page.goto('/editor-lab/bookings/BK-2048/edit?status=pending')
  await signIn(page)
  await expect(page.getByRole('heading', { name: 'Edit booking BK-2048', exact: true })).toBeFocused()
  await expect(page.getByText('Draft base version 7')).toBeVisible()
}

test('signed-in status filter, detail and browser Back retain the taught journey', async ({ page }) => {
  await page.goto('/editor-lab/bookings')
  await signIn(page)
  await page.getByLabel('Status filter').selectOption('pending')
  await expect(page.getByRole('link', { name: /BK-2048 —/ })).toHaveCount(1)
  await expect(page.getByRole('link', { name: /BK-2049 —/ })).toHaveCount(0)
  await page.getByRole('link', { name: /BK-2048 —/ }).click()
  await expect(page.getByRole('heading', { name: 'Booking BK-2048', exact: true })).toBeFocused()
  await page.goBack()
  await expect(page.getByLabel('Status filter')).toHaveValue('pending')
  await expect(page.getByRole('heading', { name: 'Bookings', exact: true })).toBeFocused()
})

test('direct edit, confirmed write, read-back, refresh and filtered membership', async ({ page }) => {
  await openEdit(page)
  await page.getByLabel('Draft status').selectOption('confirmed')
  const response = page.waitForResponse(r => r.request().method() === 'PATCH')
  await page.getByRole('button', { name: 'Save booking', exact: true }).click()
  expect((await response).status()).toBe(200)
  await expect(page.getByText('Booking saved. Version 8.')).toBeVisible()
  expect(await (await page.request.get('/api/bookings/BK-2048')).json()).toMatchObject({ status: 'confirmed', version: 8 })
  const tab = await page.context().newPage()
  await tab.goto(`${origin}/editor-lab/bookings/BK-2048/edit?status=pending`)
  await expect(tab.getByRole('heading', { name: 'Edit booking BK-2048', exact: true })).toBeFocused()
  await expect(tab.getByLabel('Draft status')).toHaveValue('confirmed')
  await tab.close()
  await page.reload()
  await expect(page.getByLabel('Draft status')).toHaveValue('confirmed')
  await expect(page.getByText('Draft base version 8')).toBeVisible()
  await page.getByRole('link', { name: 'Back to bookings' }).click()
  await expect(page.getByLabel('Status filter')).toHaveValue('pending')
  await expect(page.getByText('No bookings match this filter.')).toBeVisible()
})

test('real version conflict keeps draft until explicit read-latest, not a blind retry', async ({ page }) => {
  await openEdit(page)
  expect(await page.evaluate(async () => (await fetch('/api/bookings/BK-2048', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'confirmed', version: 7 }),
  })).status)).toBe(200)
  await page.getByLabel('Draft status').selectOption('cancelled')
  const response = page.waitForResponse(r => r.request().method() === 'PATCH')
  await page.getByRole('button', { name: 'Save booking', exact: true }).click()
  expect((await response).status()).toBe(409)
  await expect(page.getByRole('alert')).toContainText('Version conflict')
  await expect(page.getByLabel('Draft status')).toHaveValue('cancelled')
  await expect(page.getByText('Draft base version 7')).toBeVisible()
  await page.getByRole('button', { name: 'Read latest version' }).click()
  await expect(page.getByText('Draft base version 8')).toBeVisible()
  await expect(page.getByLabel('Draft status')).toHaveValue('cancelled')
  await page.getByRole('button', { name: 'Save booking', exact: true }).click()
  await expect(page.getByText('Booking saved. Version 9.')).toBeVisible()
})

test('normal Viewer route denial and unchanged server record; sign-out resets scope', async ({ page }) => {
  await page.goto('/editor-lab/bookings/BK-2048/edit')
  await signIn(page, 'Viewer')
  await expect(page.getByRole('heading', { name: 'Edit not permitted' })).toBeFocused()
  await expect(page.getByLabel('Draft status')).toHaveCount(0)
  expect(await page.evaluate(async () => (await fetch('/api/bookings/BK-2048', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'confirmed', version: 7 }),
  })).status)).toBe(403)
  expect(await (await page.request.get('/api/bookings/BK-2048')).json()).toMatchObject({ status: 'pending', version: 7 })
  await page.getByRole('button', { name: 'Sign out' }).click()
  await signIn(page)
  await expect(page.getByText('Draft base version 7')).toBeVisible()
})

test('loading, failed data read, retry and missing record remain distinct from code loading', async ({ page }) => {
  let release!: () => void
  const held = new Promise<void>(resolve => { release = resolve })
  await page.route('**/api/bookings/BK-2048', async route => { await held; await route.fulfill({ status: 503, json: { message: 'isolated data failure' } }) })
  await page.goto('/editor-lab/bookings/BK-2048/edit')
  await signIn(page)
  await expect(page.getByText('Loading booking data…')).toBeVisible()
  release()
  await expect(page.getByRole('alert')).toContainText('Could not load booking data')
  await page.unroute('**/api/bookings/BK-2048')
  await page.getByRole('button', { name: 'Retry booking data' }).click()
  await expect(page.getByText('Draft base version 7')).toBeVisible()
  await page.goto('/editor-lab/bookings/MISSING/edit')
  await expect(page.getByRole('alert')).toHaveText('Booking not found.')
})

test('failed write retains draft; read latest reconciles before retry', async ({ page }) => {
  await openEdit(page)
  await page.route('**/api/bookings/BK-2048', route => route.request().method() === 'PATCH' ? route.abort('failed') : route.continue())
  await page.getByLabel('Draft status').selectOption('confirmed')
  await page.getByRole('button', { name: 'Save booking', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Could not confirm')
  await expect(page.getByLabel('Draft status')).toHaveValue('confirmed')
  await page.unroute('**/api/bookings/BK-2048')
  await page.getByRole('button', { name: 'Read latest version' }).click()
  await expect(page.getByText('Now editing version 7. Review your retained draft.')).toBeVisible()
})

test('signing out during write cannot display old account state in the next scope', async ({ page }) => {
  await openEdit(page)
  await page.getByLabel('Draft status').selectOption('confirmed')
  const response = page.waitForResponse(r => r.request().method() === 'PATCH')
  await page.getByRole('button', { name: 'Save booking', exact: true }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await response
  await signIn(page)
  await expect(page.getByText('Draft base version 7')).toBeVisible()
  await expect(page.getByLabel('Draft status')).toHaveValue('pending')
})

test('split defers editor code, retains shell while held, focuses after load and reuses resolved import', async ({ page }) => {
  test.skip(mode !== 'editor-split')
  let release!: () => void
  const held = new Promise<void>(resolve => { release = resolve })
  let requests = 0
  await page.route(`**/${dynamic.file}`, async route => { requests++; await held; await route.continue() })
  await page.goto('/editor-lab/bookings')
  await signIn(page)
  expect(requests).toBe(0)
  await page.getByRole('link', { name: /BK-2048 —/ }).click()
  await page.getByRole('link', { name: 'Edit booking', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Loading booking editor…')
  await expect(page.getByRole('navigation', { name: 'Booking navigation' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
  release()
  await expect(page.getByRole('heading', { name: 'Edit booking BK-2048', exact: true })).toBeFocused()
  await expect(page.getByLabel('Draft status')).toBeEnabled()
  await page.getByRole('link', { name: 'View booking' }).click()
  await page.getByRole('link', { name: 'Edit booking', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Edit booking BK-2048', exact: true })).toBeFocused()
  expect(requests).toBe(1)
})

test('split failed chunk reaches error boundary, reload recovers same direct URL and session', async ({ page }) => {
  test.skip(mode !== 'editor-split')
  await page.route(`**/${dynamic.file}`, route => route.abort('failed'))
  await page.goto('/editor-lab/bookings/BK-2048/edit?status=pending')
  await signIn(page)
  await expect(page.getByRole('heading', { name: 'Booking editor unavailable' })).toBeFocused()
  await expect(page.getByRole('navigation', { name: 'Booking navigation' })).toBeVisible()
  await page.unroute(`**/${dynamic.file}`)
  await page.getByRole('button', { name: 'Reload editor page' }).click()
  await expect(page).toHaveURL(/\/editor-lab\/bookings\/BK-2048\/edit\?status=pending$/)
  await expect(page.getByRole('heading', { name: 'Edit booking BK-2048', exact: true })).toBeFocused()
  await expect(page.getByText('Draft base version 7')).toBeVisible()
})
