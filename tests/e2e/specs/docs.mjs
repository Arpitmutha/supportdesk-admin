// Opt-in: regenerates the README screenshots in docs/screenshots from the default
// sample data and the default "Demo Admin" profile. Run with `npm run screenshots`.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DESKTOP } from '../lib/session.mjs'

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs', 'screenshots')
const TABLET = { width: 834, height: 1112 }
const PHONE = { width: 390, height: 844 }

export default async function docs(t) {
  const { check, evaluate, go, open, sleep } = t
  mkdirSync(outDir, { recursive: true })

  async function shot(name) {
    // Let chart entry animations finish and drop focus rings / hover states.
    await sleep(1600)
    await evaluate('(document.activeElement?.blur(), window.scrollTo(0, 0), true)')
    await t.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 })
    await sleep(150)
    const { data } = await t.send('Page.captureScreenshot', { format: 'webp', quality: 80 })
    const file = path.join(outDir, `${name}.webp`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    const kb = Math.round(statSync(file).size / 1024)
    check(`Screenshot ${name}.webp`, kb > 5, `${kb} KB`)
  }

  // Default data, default preferences, light theme.
  await t.colorScheme('light')
  await t.viewport(DESKTOP)
  await open('/login')
  await evaluate('(localStorage.clear(), true)')
  await open('/login')
  await shot('login')

  await t.signIn()
  const pages = [
    ['overview', '/'],
    ['tickets', '/tickets'],
    ['ticket-details', '/tickets/TKT-1016'],
    ['customers', '/customers'],
    ['agents', '/agents'],
    ['analytics', '/analytics'],
    ['settings', '/settings?section=appearance'],
  ]
  for (const [name, route] of pages) {
    await go(route)
    await shot(name)
  }

  const profile = await evaluate(`document.querySelector('[aria-label="Open profile menu"]').innerText`)
  check('Screenshots use the default demo profile', profile.includes('Demo Admin'), profile)

  await evaluate(`(localStorage.setItem('supportdesk:settings:v1', JSON.stringify({ theme: 'dark' })), true)`)
  await go('/')
  await shot('overview-dark')
  await go('/analytics')
  await shot('analytics-dark')
  await evaluate(`(localStorage.removeItem('supportdesk:settings:v1'), true)`)

  await t.viewport(TABLET, true)
  await go('/tickets')
  await shot('tablet-tickets')

  await t.viewport(PHONE, true)
  await go('/')
  await shot('mobile-overview')
  await go('/tickets/TKT-1016')
  await shot('mobile-ticket-details')

  await t.viewport(DESKTOP)
  await t.colorScheme('')
}
