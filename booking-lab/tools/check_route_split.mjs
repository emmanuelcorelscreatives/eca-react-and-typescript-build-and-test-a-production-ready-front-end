// Browser comparison of two local static builds. No API, credentials or hosting.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { expect, chromium } from '@playwright/test'
import { preview } from 'vite'

const viewport = { width: 1280, height: 720 }
const network = { offline: false, latency: 60, downloadThroughput: 500_000, uploadThroughput: 375_000 }
const cpuRate = 4
const modes = ['baseline', 'split']
const artifacts = Object.fromEntries(await Promise.all(modes.map(async mode => {
  const outDir = `dist/${mode}`
  const manifest = JSON.parse(await readFile(`${outDir}/.vite/manifest.json`, 'utf8'))
  const detail = manifest['src/routing/BookingDetailPage.tsx']
  if (mode === 'split') assert.ok(detail?.isDynamicEntry, 'Split build must have a dynamic detail entry')
  else assert.equal(detail, undefined, 'Baseline should not have a separate detail entry')
  return [mode, { outDir, detailFile: detail?.file ?? null }]
})))

async function run(browser, artifact, direct = false) {
  const { outDir, detailFile } = artifact
  const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0, strictPort: true } })
  try {
    const address = server.httpServer.address()
    assert.ok(address && typeof address !== 'string')
    const origin = `http://127.0.0.1:${address.port}`
    const context = await browser.newContext({ viewport })
    try {
      const page = await context.newPage()
      page.setDefaultTimeout(15_000)
      const cdp = await context.newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
      await cdp.send('Network.emulateNetworkConditions', network)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuRate })
      const requests = []
      const failures = []
      page.on('request', request => requests.push(new URL(request.url()).pathname))
      page.on('requestfailed', request => failures.push(request.url()))
      page.on('response', response => { if (!response.ok()) failures.push(response.status() + ' ' + response.url()) })
      page.on('pageerror', error => failures.push(error.message))
      await page.addInitScript(() => {
        window.labLcp = null
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) window.labLcp = entry.startTime
        }).observe({ type: 'largest-contentful-paint', buffered: true })
      })

      const detailHeading = page.getByRole('heading', { name: 'Booking BK-101', exact: true })
      const checkDetail = async () => {
        await expect(detailHeading).toBeFocused()
        await expect(page.getByText('Avery Chen', { exact: true })).toBeVisible()
        await expect(page).toHaveTitle('Booking BK-101 | Booking dashboard')
      }
      const requestedDetail = () => detailFile !== null && requests.includes(`/${detailFile}`)
      if (direct) {
        await page.goto(`${origin}/bookings/BK-101?q=Avery`)
        await checkDetail()
        assert.equal(requestedDetail(), detailFile !== null)
      } else {
        await page.goto(`${origin}/bookings`)
        await expect(page.getByRole('heading', { name: 'Bookings', exact: true })).toBeFocused()
        await expect(page.getByRole('link', { name: /^Booking BK-/ })).toHaveCount(3)
        await page.waitForFunction(() => typeof window.labLcp === 'number')
        assert.equal(requestedDetail(), false, 'Detail JS must not be requested by the split list')
        const initial = await page.evaluate(() => {
          const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
          return {
            lcpMs: window.labLcp,
            requestCount: entries.length,
            transferBytes: entries.reduce((sum, entry) => sum + entry.transferSize, 0),
            jsTransferBytes: entries.filter(entry => new URL(entry.name).pathname.endsWith('.js'))
              .reduce((sum, entry) => sum + entry.transferSize, 0),
          }
        })
        assert.ok(initial.jsTransferBytes > 0, 'Expected real same-origin JavaScript transfer')
        await page.getByLabel('Search guests').fill('Avery')
        await expect(page.getByRole('link', { name: /^Booking BK-/ })).toHaveCount(1)
        const open = page.getByRole('link', { name: 'Booking BK-101: Avery Chen' })
        // Time from the trusted click event to usable (focused) detail, not setup/actionability checks.
        await open.evaluate(element => element.addEventListener('click', () => performance.mark('detail-click'), { once: true }))
        await page.locator('main').evaluate(element => {
          const onFocus = event => {
            if (event.target.textContent === 'Booking BK-101') {
              performance.mark('detail-focus')
              element.removeEventListener('focusin', onFocus)
            }
          }
          element.addEventListener('focusin', onFocus)
        })
        await open.click()
        await expect(page).toHaveURL(/\/bookings\/BK-101\?q=Avery$/)
        await checkDetail()
        assert.equal(requestedDetail(), detailFile !== null)
        const detailFocusMs = await page.evaluate(() => performance.measure('click-to-focus', 'detail-click', 'detail-focus').duration)
        const detailJsTransferBytes = detailFile === null ? 0 : await page.evaluate(file =>
          performance.getEntriesByName(new URL(file, location.origin).href)[0]?.transferSize ?? 0, detailFile)
        if (detailFile) assert.ok(detailJsTransferBytes > 0, 'Expected a real deferred JS transfer')
        await page.goBack()
        await expect(page.getByLabel('Search guests')).toHaveValue('Avery')
        await expect(page.getByRole('heading', { name: 'Bookings', exact: true })).toBeFocused()
        await expect(page.getByRole('link', { name: /^Booking BK-/ })).toHaveCount(1)
        assert.deepEqual(failures, [])
        assert.ok(!requests.some(path => path.startsWith('/api/')), 'The static exercise must not call the API')
        return { ...initial, detailFocusMs, detailJsTransferBytes }
      }
      assert.deepEqual(failures, [])
      assert.ok(!requests.some(path => path.startsWith('/api/')))
      return { directDetailPassed: true }
    } finally {
      await context.close()
    }
  } finally {
    await server.close()
  }
}

const browser = await chromium.launch()
try {
  const runs = { baseline: [], split: [] }
  for (let sample = 0; sample < 3; sample++) {
    for (const mode of sample % 2 === 0 ? modes : [...modes].reverse()) {
      runs[mode].push(await run(browser, artifacts[mode]))
    }
  }
  const direct = {}
  for (const mode of modes) direct[mode] = await run(browser, artifacts[mode], true)
  const medians = Object.fromEntries(modes.map(mode => [mode, Object.fromEntries(
    Object.keys(runs[mode][0]).map(key => [key, runs[mode].map(row => row[key]).sort((a, b) => a - b)[1]]),
  )]))
  // Do not impose a timing threshold on a shared workstation, or assume splitting saves bytes.
  console.log(JSON.stringify({
    scope: 'Local static Chromium snapshot; illustrative, not a production benchmark or API result.',
    node: process.version, chromium: browser.version(), platform: process.platform, viewport,
    network, cpuRate, networkCacheDisabled: true, sampleOrder: ['baseline/split', 'split/baseline', 'baseline/split'],
    artifacts, runs, medians, direct,
  }, null, 2))
} finally {
  await browser.close()
}
