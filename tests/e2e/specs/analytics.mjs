// Phase 4: analytics figures recomputed independently here and compared with the page.
import { downloadCsv } from '../lib/download.mjs'
import { STORAGE_KEY } from '../lib/session.mjs'

const DAY = 86_400_000
const isDone = (t) => t.status === 'resolved' || t.status === 'closed'
const isActive = (t) => t.status === 'open' || t.status === 'in_progress'
const pct = (n) => (n === null ? '—' : `${Math.round(n)}%`)
function hours(h) {
  if (h === null) return '—'
  if (h < 1) return `${Math.round(h * 60)}m`
  if (h < 24) return `${h.toFixed(1).replace(/\.0$/, '')}h`
  const d = Math.floor(h / 24)
  const r = Math.round(h % 24)
  return r ? `${d}d ${r}h` : `${d}d`
}
const startOfDay = (t) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
const ymd = (t) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** The documented semantics: tickets created in [start, end) matching category/agent (current assignee). */
function expected(tickets, { start = null, category = 'all', agent = 'all' } = {}) {
  const set = tickets.filter((t) => {
    const c = new Date(t.createdAt).getTime()
    if (start !== null && c < start) return false
    if (category !== 'all' && t.category !== category) return false
    if (agent === 'unassigned') return t.assigneeId === null
    if (agent !== 'all') return t.assigneeId === agent
    return true
  })
  const done = set.filter(isDone)
  const durations = done.filter((t) => t.resolvedAt).map((t) => (Date.parse(t.resolvedAt) - Date.parse(t.createdAt)) / 3_600_000)
  const ratings = set.map((t) => t.satisfaction).filter((r) => r !== null)
  return {
    set,
    total: String(set.length),
    resolved: String(done.length),
    rate: set.length ? pct((done.length / set.length) * 100) : '—',
    avg: hours(durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null),
    backlog: String(set.filter(isActive).length),
    csat: ratings.length ? pct((ratings.filter((r) => r >= 4).length / ratings.length) * 100) : '—',
  }
}

export default async function analytics(t) {
  const { check, step, evaluate, waitFor, go, data, url } = t
  const kpis = () =>
    evaluate(`({ total: __t.metric('Total tickets'), resolved: __t.metric('Resolved tickets'), rate: __t.metric('Resolution rate'), avg: __t.metric('Avg. resolution'), backlog: __t.metric('Active backlog'), csat: __t.metric('CSAT') })`)
  const same = (a, e) => ['total', 'resolved', 'rate', 'avg', 'backlog', 'csat'].every((k) => a[k] === e[k])
  const show = (a) => `${a.total} tickets, ${a.resolved} resolved, ${a.rate}, ${a.avg}, backlog ${a.backlog}, CSAT ${a.csat}`
  const waitTotal = (n) => waitFor(`__t.metric('Total tickets') === '${n}'`, `total ${n}`)

  await t.resetData()
  const d = await data()
  const now = Date.now()

  await step('Navigation', async () => {
    await go('/analytics')
    check('Analytics page replaces the placeholder', (await evaluate(`document.querySelector('main h1').textContent`)) === 'Analytics' && !(await evaluate('__t.text()')).includes('not available'))
    check('Default period is the last 30 days', (await evaluate(`document.querySelector('[aria-pressed=true]')?.textContent`)) === 'Last 30 days')
  })

  await step('KPI accuracy', async () => {
    await go('/analytics?range=all')
    const e = expected(d.tickets)
    const a = await kpis()
    check('All time: all six KPIs match independent calculation', same(a, e), `page: ${show(a)} | expected: ${show(e)}`)
    check('Trend created total equals ticket total', (await evaluate(`document.querySelector('[data-series=created]').textContent`)) === e.total)
    const statusOpen = await evaluate(`[...__t.section('By status').querySelectorAll('li')].find(li => li.innerText.startsWith('Open'))?.querySelector('.font-semibold').textContent`)
    check('Status distribution matches data', statusOpen === String(e.set.filter((x) => x.status === 'open').length), statusOpen)
    const billing = await evaluate(`[...__t.section('By category').querySelectorAll('li')].find(li => li.innerText.startsWith('Billing'))?.querySelector('.font-semibold').textContent`)
    check('Category distribution matches data', billing === String(e.set.filter((x) => x.category === 'Billing').length), billing)
    const urgent = await evaluate(`[...__t.section('By priority').querySelectorAll('li')].find(li => li.innerText.startsWith('Urgent'))?.querySelector('.font-semibold').textContent`)
    check('Priority distribution matches data', urgent === String(e.set.filter((x) => x.priority === 'urgent').length), urgent)
    const fives = await evaluate(`[...__t.section('Satisfaction ratings').querySelectorAll('li')].find(li => li.innerText.startsWith('5 stars'))?.querySelector('.font-semibold').textContent`)
    check('Satisfaction distribution matches data', fives === String(e.set.filter((x) => x.satisfaction === 5).length), fives)

    const neha = d.agents.find((a) => a.name === 'Neha Sharma')
    const row = await evaluate(`[...document.querySelectorAll('[data-testid=agent-performance] tbody tr')].find(r => r.innerText.includes('Neha Sharma'))?.querySelectorAll('td') && [...[...document.querySelectorAll('[data-testid=agent-performance] tbody tr')].find(r => r.innerText.includes('Neha Sharma')).querySelectorAll('td')].map(td => td.textContent.trim())`)
    const mine = d.tickets.filter((x) => x.assigneeId === neha.id)
    check('Agent performance: assigned and resolved match', row?.[1] === String(mine.length) && row?.[2] === String(mine.filter(isDone).length), row?.slice(1, 3).join('/'))
    const ageingTotal = await evaluate(`[...__t.section('Backlog ageing').querySelectorAll('li .font-semibold')].reduce((s, el) => s + Number(el.textContent), 0)`)
    check('Ageing buckets add up to the backlog', String(ageingTotal) === e.backlog, `${ageingTotal}`)
    const workloadRows = await evaluate(`__t.section('Workload distribution').querySelectorAll('li').length`)
    check('Workload lists every agent plus Unassigned', workloadRows === d.agents.length + 1)
  })

  await step('Tooltips', async () => {
    // A real pointer hover (headless pages have no window focus, so focus events are unreliable)
    const r = await evaluate(`(() => { const b = document.querySelector('button[aria-label*="Resolution rate"]').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
    await t.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y })
    await waitFor(`[...document.querySelectorAll('[role=tooltip]')].some(el => !el.classList.contains('hidden') && el.textContent.includes('Resolved or closed tickets'))`, 'tooltip')
    check('KPI tooltip explains the calculation on hover', true)
    const described = await evaluate(`document.getElementById(document.querySelector('button[aria-label*="CSAT"]').getAttribute('aria-describedby'))?.textContent ?? ''`)
    check('Tooltip text is linked for screen readers', described.includes('4 or 5'))
    await t.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 })
    check('Calculation notes are available', (await evaluate(`document.querySelector('main details summary').textContent`)).includes('How these figures are calculated'))
  })

  await step('Date filters', async () => {
    await go('/analytics')
    for (const [label, days, key] of [['Last 7 days', 7, '7d'], ['Last 90 days', 90, '90d'], ['Last 30 days', 30, null]]) {
      const start = startOfDay(now) - (days - 1) * DAY
      // DST-safe: same local-midnight arithmetic as the app
      const s = new Date(startOfDay(now))
      s.setDate(s.getDate() - (days - 1))
      const e = expected(d.tickets, { start: s.getTime() || start })
      await evaluate(`__t.click(${JSON.stringify(label)}, '[role=group] button')`)
      await waitFor(key ? `location.search.includes('range=${key}')` : `!location.search.includes('range=')`, label)
      await waitTotal(e.total)
      check(`${label}: KPIs match`, same(await kpis(), e), show(await kpis()))
    }
    await evaluate(`__t.click('Custom', '[role=group] button')`)
    await waitFor(`!!document.querySelector('#analytics-from') && document.querySelector('#analytics-from').value !== ''`, 'custom inputs')
    check('Custom range starts from the period being shown', (await evaluate(`document.querySelector('#analytics-to').value`)) === ymd(now))
    // Wait for each date to reach the URL before the next change, as a person typing would.
    await evaluate(`__t.set('#analytics-from', '${ymd(now)}')`)
    await waitFor(`location.search.includes('from=${ymd(now)}')`, 'from applied')
    await evaluate(`__t.set('#analytics-to', '${ymd(now - 5 * DAY)}')`)
    await waitFor(`!!document.querySelector('#analytics-range-error')`, 'range error')
    check('Custom range: start after end is rejected', (await evaluate(`document.querySelector('#analytics-range-error').textContent`)).includes('on or before'))
    const from = new Date(startOfDay(now))
    from.setDate(from.getDate() - 14)
    await evaluate(`__t.set('#analytics-from', '${ymd(from.getTime())}')`)
    await waitFor(`location.search.includes('from=${ymd(from.getTime())}')`, 'from applied')
    await evaluate(`__t.set('#analytics-to', '${ymd(now)}')`)
    const e = expected(d.tickets, { start: from.getTime() })
    await waitTotal(e.total)
    check('Custom range (last 15 days): KPIs match', same(await kpis(), e), show(await kpis()))
    check('Custom range is kept in the URL', (await url()).includes('range=custom') && (await url()).includes(`from=${ymd(from.getTime())}`))
    await t.reload()
    check('Filters persist after refresh', (await evaluate(`document.querySelector('#analytics-from').value`)) === ymd(from.getTime()) && (await evaluate(`__t.metric('Total tickets')`)) === e.total)
  })

  await step('Category and agent filters', async () => {
    await go('/analytics?range=all')
    await evaluate(`__t.set('#analytics-category', 'Technical')`)
    let e = expected(d.tickets, { category: 'Technical' })
    await waitTotal(e.total)
    check('Category filter: KPIs match', same(await kpis(), e), show(await kpis()))
    check('Category filter updates distributions', (await evaluate(`[...__t.section('By category').querySelectorAll('li')].filter(li => li.querySelector('.font-semibold').textContent !== '0').length`)) === 1)
    const neha = d.agents.find((a) => a.name === 'Neha Sharma').id
    await evaluate(`__t.set('#analytics-agent', '${neha}')`)
    e = expected(d.tickets, { category: 'Technical', agent: neha })
    await waitTotal(e.total)
    check('Category + agent filter: KPIs match', same(await kpis(), e), show(await kpis()))
    check('Agent filter narrows the performance table', (await evaluate(`document.querySelectorAll('[data-testid=agent-performance] tbody tr').length`)) === 1)
    await evaluate(`__t.set('#analytics-category', 'all')`)
    await evaluate(`__t.set('#analytics-agent', 'unassigned')`)
    e = expected(d.tickets, { agent: 'unassigned' })
    await waitTotal(e.total)
    check('Unassigned filter: KPIs match', same(await kpis(), e), show(await kpis()))
    check('Scope line names the filters', (await evaluate(`document.querySelector('[data-testid=report-scope]').innerText`)).includes('Unassigned'))
    await evaluate(`__t.click('Reset filters', 'main button')`)
    await waitFor(`location.search === ''`, 'reset')
    check('Reset filters restores the default report', (await evaluate(`document.querySelector('#analytics-agent').value`)) === 'all')
  })

  await step('CSV export', async () => {
    // A name a spreadsheet would execute as a formula, to check the export neutralises it.
    await evaluate(`(() => { const d = __t.data(); d.agents[0].name = '=HYPERLINK("http://x","y")'; localStorage.setItem('${STORAGE_KEY}', JSON.stringify(d)); return true })()`)
    await go('/analytics?range=all&category=Billing')
    const shown = await kpis()
    const csv = await downloadCsv(t, 'Export CSV')
    check('Analytics CSV downloads', !!csv, csv?.name)
    if (csv) {
      const value = (section, item, metric) => csv.lines.find((l) => l.startsWith(`${section},${item},${metric},`))?.split(',').slice(3).join(',')
      check('CSV header', csv.lines[0] === 'Section,Item,Metric,Value')
      check('CSV records the filters', value('Report', 'Filter', 'Category') === 'Billing')
      check(
        'CSV KPIs match the displayed report',
        value('KPI', 'Total tickets', 'Count') === shown.total &&
          value('KPI', 'Resolved tickets', 'Count') === shown.resolved &&
          value('KPI', 'Resolution rate', 'Percent') === shown.rate &&
          value('KPI', 'Average resolution time', 'Duration') === shown.avg &&
          value('KPI', 'Active backlog', 'Count') === shown.backlog &&
          value('KPI', 'Customer satisfaction (CSAT)', 'Percent') === shown.csat,
        JSON.stringify(shown),
      )
      const trendCreated = csv.lines.filter((l) => l.startsWith('Trend,') && l.includes(',Created,')).reduce((s, l) => s + Number(l.split(',').pop()), 0)
      check('CSV trend adds up to the ticket total', String(trendCreated) === shown.total)
      const formula = csv.lines.find((l) => l.includes('HYPERLINK'))
      check('CSV neutralises spreadsheet formulas', !!formula && formula.includes(`"'=HYPERLINK(`) && !formula.startsWith('='), formula)
    }
  })

  await step('Empty data', async () => {
    await go('/analytics?range=custom&from=2001-01-01&to=2001-01-31')
    check('Period without tickets shows an empty state', (await evaluate('__t.text()')).includes('No tickets in this report'))
    const a = await kpis()
    check('Empty period: totals are 0 and ratios are not invented', a.total === '0' && a.rate === '—' && a.avg === '—' && a.csat === '—', show(a))
    check('Export disabled when there is nothing to export', await evaluate(`__t.byText('Export CSV', 'main button').disabled`))
    await evaluate(`(() => { const d = __t.data(); d.tickets = []; d.messages = []; d.activities = []; localStorage.setItem('${STORAGE_KEY}', JSON.stringify(d)); return true })()`)
    await go('/analytics?range=all')
    check('No tickets at all: empty state, no errors', (await evaluate('__t.text()')).includes('No tickets in this report') && (await evaluate(`__t.metric('Total tickets')`)) === '0')
    check('No tickets at all: charts show empty messages', (await evaluate(`__t.section('Agent performance').innerText`)).includes('0'))
    await go('/')
    check('Overview still renders with no tickets', (await evaluate(`document.querySelector('main h1').textContent`)).length > 0)
  })
}
