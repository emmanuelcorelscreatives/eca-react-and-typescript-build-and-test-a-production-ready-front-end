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

// L34 adaptation: persona selection is a real local HTTP operation, NOT password authentication.
test('one controlled503 preserves notes, reconciles, saves once and reads persisted notes from detail after reload', async ({ page }) => {
  const remote: string[] = []
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin !== origin) { remote.push(route.request().url()); return route.abort() }
    return route.continue()
  })
  await page.goto('/editor-lab/bookings')
  await expect(page.getByRole('button', { name: 'Continue as Editor' })).toBeVisible()
  const session = page.waitForResponse(r => new URL(r.url()).pathname === '/api/session' && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Continue as Editor' }).click()
  expect((await session).status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Bookings', exact: true })).toBeVisible()
  await expect(page).toHaveURL(/\/editor-lab\/bookings$/)
  await page.getByRole('link', { name: 'BK-2048 — Maya Chen' }).click()
  await expect(page).toHaveURL(/\/editor-lab\/bookings\/BK-2048$/)
  await page.getByRole('link', { name: 'Edit booking', exact: true }).click()
  const notes = page.getByLabel('Guest notes')
  await expect(notes).toBeEnabled()
  const draft = 'Browser journey – supplied synthetic note'
  await notes.fill(draft)
  let intercepted = 0, passedWrites = 0
  await page.route('**/api/bookings/*', async route => {
    const req = route.request()
    if (req.method() === 'PATCH' && new URL(req.url()).pathname === endpoint) {
      if (intercepted === 0) {
        intercepted++
        await route.fulfill({ status: 503, json: { message: 'Controlled exercise failure' } })
        return
      }
      passedWrites++
    }
    await route.continue()
  })
  const failed = page.waitForResponse(r => new URL(r.url()).pathname === endpoint && r.request().method() === 'PATCH' && r.status() === 503)
  await page.getByRole('button', { name: 'Save booking', exact: true }).click()
  await failed
  await expect(page.getByRole('alert')).toContainText('Could not confirm')
  await expect(notes).toHaveValue(draft)
  await expect(page.getByRole('button', { name: 'Save booking', exact: true })).toBeDisabled()
  const unchanged = await (await page.request.get(endpoint)).json()
  expect(unchanged).toMatchObject({ notes: null, version: 7 })
  // Unlike the old worksheet's immediate retry, retain the shipped ambiguity-safe read guard.
  const read = page.waitForResponse(r => new URL(r.url()).pathname === endpoint && r.request().method() === 'GET')
  await page.getByRole('button', { name: 'Read latest version' }).click()
  expect((await read).status()).toBe(200)
  await expect(page.getByText('Now editing version 7. Review your retained draft.')).toBeVisible()
  await expect(notes).toHaveValue(draft)
  const saved = page.waitForResponse(r => new URL(r.url()).pathname === endpoint && r.request().method() === 'PATCH' && r.status() === 200)
  await page.getByRole('button', { name: 'Save booking', exact: true }).click()
  const response = await saved
  expect(await response.json()).toMatchObject({ notes: draft, version: 8 })
  await expect(page.getByText('Booking saved. Version 8.')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('link', { name: 'View booking', exact: true }).click()
  await expect(page).toHaveURL(/\/editor-lab\/bookings\/BK-2048$/)
  await expect(page.getByTestId('detail-guest-notes')).toHaveText(draft)
  await page.reload()
  await expect(page.getByTestId('detail-guest-notes')).toHaveText(draft)
  await expect(page.getByText('Saved version: 8', { exact: true })).toBeVisible()
  expect(intercepted).toBe(1)
  expect(passedWrites).toBe(1)
  expect(remote).toEqual([])
})
