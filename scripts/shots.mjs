// Lokale Sichtprüfung: nimmt Screenshots der laufenden App auf (Standard: http://localhost:3100).
// Aufruf: node scripts/shots.mjs [pfad …]   – legt bei Bedarf das lokale Testkonto an.
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const BASE = process.env.SHOT_BASE ?? 'http://localhost:3100'
const OUT = process.env.SHOT_OUT ?? '.data/shots'
const USER = { username: 'Noah', displayName: 'Noah', password: 'Lokales-Testpasswort-42', setupToken: process.env.SETUP_TOKEN ?? 'lokaler-einrichtungscode-123' }
const paths = process.argv.slice(2)
const targets = paths.length ? paths : ['/']
const VIEWPORTS = {
  mobil: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  klein: { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  tablet: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  ultrawide: { viewport: { width: 2560, height: 1080 }, deviceScaleFactor: 1 },
}
const only = process.env.SHOT_VIEW ? process.env.SHOT_VIEW.split(',') : ['mobil', 'desktop']

await mkdir(OUT, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] })

async function signIn(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
  if (page.url().includes('/einrichtung')) {
    const pw = page.locator('input[type=password]')
    await pw.nth(0).fill(USER.setupToken)
    await page.getByLabel('Benutzername').fill(USER.username)
    await page.getByLabel('Anzeigename').fill(USER.displayName)
    await pw.nth(1).fill(USER.password)
    await pw.nth(2).fill(USER.password)
    await page.getByRole('button', { name: 'Konto anlegen' }).click()
  } else if (page.url().includes('/login')) {
    await page.getByLabel('Benutzername').fill(USER.username)
    await page.locator('input[type=password]').fill(USER.password)
    await page.getByRole('button', { name: 'Anmelden' }).click()
  }
  await page.waitForURL((u) => !/\/(login|einrichtung)/.test(u.pathname), { timeout: 30_000 })
}

const problems = []
for (const view of only) {
  const context = await browser.newContext({ ...VIEWPORTS[view], locale: 'de-DE', timezoneId: 'Europe/Berlin', colorScheme: 'dark' })
  const page = await context.newPage()
  page.on('console', (m) => m.type() === 'error' && problems.push(`[${view}] Konsole: ${m.text().slice(0, 300)}`))
  page.on('pageerror', (e) => problems.push(`[${view}] Seitenfehler: ${e.message.slice(0, 300)}`))
  if (!process.env.SHOT_ANON) await signIn(page)
  for (const p of targets) {
    await page.goto(`${BASE}${p}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(Number(process.env.SHOT_WAIT ?? 900))
    const name = `${view}${p.replace(/[^a-z0-9]+/gi, '-').replace(/-$/, '') || '-home'}.png`
    await page.screenshot({ path: `${OUT}/${name}`, fullPage: process.env.SHOT_FULL === '1' })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    if (overflow > 1) problems.push(`[${view}] ${p}: Inhalt ragt horizontal ${overflow}px über den Bildschirm`)
    console.log(`${name}  (${page.url()})`)
  }
  await context.close()
}
await browser.close()
if (problems.length) {
  console.log('\nAuffälligkeiten:\n' + [...new Set(problems)].join('\n'))
  process.exitCode = 2
}
