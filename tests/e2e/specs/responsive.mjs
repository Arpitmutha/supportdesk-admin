// Desktop and mobile layout checks plus screenshots (saved to the artifacts directory).
import { DESKTOP, MOBILE } from '../lib/session.mjs'

const TABLET = { width: 834, height: 1112 }

const PAGES = [
  ['overview', '/'],
  ['tickets', '/tickets'],
  ['ticket-detail', '/tickets/TKT-1001'],
  ['customers', '/customers'],
  ['customer-detail', '/customers/CUS-001'],
  ['agents', '/agents'],
  ['agent-detail', '/agents/AGT-01'],
  ['analytics', '/analytics?range=all'],
  ['settings', '/settings'],
  ['settings-data', '/settings?section=data'],
]

export default async function responsive(t) {
  const { check, step, evaluate, waitFor, go } = t
  const overflow = `document.documentElement.scrollWidth - window.innerWidth`

  await t.resetData()

  try {
    await step('Desktop', async () => {
      await t.viewport(DESKTOP)
      for (const [name, path] of PAGES) {
        await go(path)
        check(`Desktop ${name}: no horizontal overflow`, (await evaluate(overflow)) <= 0)
        await t.screenshot(`desktop-${name}`)
      }
      await go('/agents/AGT-01')
      const scroll = await evaluate(`(() => { const el = __t.section('Assigned tickets').querySelector('.overflow-x-auto'); return el.scrollWidth - el.clientWidth })()`)
      check('Desktop agent profile: assigned tickets table fits without scrolling', scroll <= 0, `${scroll}px`)
      await go('/customers')
      check('Desktop customers: table visible, cards hidden', await evaluate(`__t.visible(document.querySelector('main table')) && !__t.visible(document.querySelector('main ul.lg\\\\:hidden'))`))
    })

    await step('Tablet', async () => {
      await t.viewport(TABLET, true)
      for (const [name, path] of PAGES) {
        await go(path)
        const extra = await evaluate(overflow)
        check(`Tablet ${name}: no horizontal page overflow`, extra <= 0, `${extra}px`)
        await t.screenshot(`tablet-${name}`)
      }
      for (const [name, path, sort] of [['tickets', '/tickets', '#sort-tickets'], ['customers', '/customers', null], ['agents', '/agents', null]]) {
        await go(path)
        const ok = await evaluate(`!__t.visible(document.querySelector('main table')) && document.querySelectorAll('main ul.lg\\\\:hidden > li').length > 0`)
        const sortOk = sort ? await evaluate(`__t.visible(document.querySelector('${sort}'))`) : true
        check(`Tablet ${name}: readable card list (no squeezed table) with sort control`, ok && sortOk)
      }
    })

    await step('Mobile', async () => {
      await t.viewport(MOBILE, true)
      for (const [name, path] of PAGES) {
        await go(path)
        const extra = await evaluate(overflow)
        check(`Mobile ${name}: no horizontal page overflow`, extra <= 0, `${extra}px`)
        await t.screenshot(`mobile-${name}`)
      }

      await go('/customers')
      check('Mobile customers: cards replace the table', await evaluate(`!__t.visible(document.querySelector('main table')) && document.querySelectorAll('main ul.lg\\\\:hidden > li').length === 10`))
      await go('/agents')
      check('Mobile agents: cards with workload meters', await evaluate(`document.querySelectorAll('main ul.lg\\\\:hidden [role=meter]').length === 6`))
      await go('/agents/AGT-01')
      const order = await evaluate(`(() => {
        const settings = [...document.querySelectorAll('main section')].find(s => s.innerText.includes('Availability & capacity'))
        const assigned = __t.section('Assigned tickets')
        return settings && assigned ? settings.getBoundingClientRect().top < assigned.getBoundingClientRect().top : false
      })()`)
      check('Mobile agent profile: availability & capacity shown before ticket tables', order)

      await go('/settings?section=data')
      check('Mobile settings: section picker shows the current section', await evaluate(`__t.visible(document.querySelector('#settings-section')) && document.querySelector('#settings-section').value === 'data'`))
      await evaluate(`__t.set('#settings-section', 'about')`)
      await waitFor(`location.search.includes('section=about')`, 'section change')
      check('Mobile settings: picking a section navigates', true)
      await go('/analytics')
      const buttons = await evaluate(`[...document.querySelectorAll('[aria-label="Date range"] button')].every(b => { const r = b.getBoundingClientRect(); return r.right <= window.innerWidth && r.width > 0 })`)
      check('Mobile analytics: every date range button is visible', buttons)

      await go('/customers')
      await evaluate(`__t.click('Add customer', 'main button')`)
      await waitFor(`!!document.querySelector('#customer-form')`, 'form')
      const dialog = await evaluate(`(() => { const r = document.querySelector('[role=dialog]').getBoundingClientRect(); return { left: r.left, right: r.right, width: window.innerWidth } })()`)
      check('Mobile: customer form dialog fits the screen', dialog.left >= 0 && dialog.right <= dialog.width, JSON.stringify(dialog))
      await t.screenshot('mobile-customer-form')
      await evaluate(`__t.click('Cancel', '[role=dialog] button')`)
    })

    await step('Dark theme', async () => {
      await t.viewport(DESKTOP)
      await evaluate(`(localStorage.setItem('supportdesk:settings:v1', JSON.stringify({ theme: 'dark' })), true)`)
      for (const [name, path] of [['overview', '/'], ['analytics', '/analytics?range=all'], ['tickets', '/tickets'], ['settings', '/settings?section=appearance']]) {
        await go(path)
        check(`Dark ${name}: dark theme applied`, await evaluate(`document.documentElement.classList.contains('dark')`))
        await t.screenshot(`dark-desktop-${name}`)
      }
      await t.viewport(MOBILE, true)
      await go('/analytics?range=all')
      check('Dark mobile analytics: no horizontal overflow', (await evaluate(overflow)) <= 0)
      await t.screenshot('dark-mobile-analytics')
      await evaluate(`(localStorage.removeItem('supportdesk:settings:v1'), true)`)
    })
  } finally {
    await t.viewport(DESKTOP)
  }
}
