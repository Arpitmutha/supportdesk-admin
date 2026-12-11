// Phase 3: cross-module navigation, live form options and dashboard updates.
export default async function integration(t) {
  const { check, step, evaluate, waitFor, go, data } = t

  await t.resetData()

  await step('Global search → customer', async () => {
    const d = await data()
    const kabir = d.customers.find((c) => c.name.startsWith('Kabir'))
    await evaluate(`__t.set('#global-search', 'Kabir')`)
    await waitFor(`!!document.querySelector('header a[href="/customers/${kabir.id}"]')`, 'customer result')
    await evaluate(`(document.querySelector('header a[href="/customers/${kabir.id}"]').click(), true)`)
    await waitFor(`location.pathname === '/customers/${kabir.id}' && document.querySelector('main h1')?.textContent === ${JSON.stringify(kabir.name)} && document.querySelector('main')?.dataset.route === location.pathname && !document.querySelector('[data-loading]')`, 'customer nav')
    check('Global search opens customer profile', true, kabir.id)
    await evaluate(`__t.set('#global-search', 'CUS-005')`)
    await waitFor(`!!document.querySelector('header a[href="/customers/CUS-005"]')`, 'search by customer id')
    check('Global search matches customer ID', true)
    await evaluate(`__t.set('#global-search', '')`)
  })

  await step('Global search → agent', async () => {
    await go('/')
    await evaluate(`__t.set('#global-search', 'Aisha')`)
    await waitFor(`!!document.querySelector('header a[href="/agents/AGT-03"]')`, 'agent result')
    await evaluate(`(document.querySelector('header a[href="/agents/AGT-03"]').click(), true)`)
    await waitFor(`location.pathname === '/agents/AGT-03' && document.querySelector('main h1')?.textContent === 'Aisha Khan' && document.querySelector('main')?.dataset.route === location.pathname && !document.querySelector('[data-loading]')`, 'agent nav')
    check('Global search opens agent profile', true)
    check('Preview note removed from search results', !(await evaluate(`document.querySelector('header').innerText.includes('previews')`)))
  })

  await step('Ticket details links', async () => {
    const d = await data()
    const ticket = d.tickets.find((x) => x.assigneeId)
    const customer = d.customers.find((c) => c.id === ticket.customerId)
    await go(`/tickets/${ticket.id}`)
    await evaluate(`(document.querySelector('main a[href="/customers/${customer.id}"]').click(), true)`)
    await waitFor(`location.pathname === '/customers/${customer.id}' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'customer link')
    check('Ticket details: customer name opens customer profile', true, customer.name)
    await go(`/tickets/${ticket.id}`)
    await evaluate(`__t.click('View agent profile', 'main a')`)
    await waitFor(`location.pathname === '/agents/${ticket.assigneeId}' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'agent link')
    check('Ticket details: assigned agent opens agent profile', true)
  })

  await step('Overview and list links', async () => {
    await go('/')
    const workloadLink = await evaluate(`__t.section('Support agent workload')?.querySelector('a[href^="/agents/AGT"]')?.getAttribute('href')`)
    await evaluate(`(__t.section('Support agent workload').querySelector('a[href^="/agents/AGT"]').click(), true)`)
    await waitFor(`location.pathname === ${JSON.stringify(workloadLink)} && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'workload nav')
    check('Overview agent workload table opens agent profile', true, workloadLink)
    await go('/')
    const recentAgent = await evaluate(`__t.section('Recent tickets').querySelector('a[href^="/agents/"]')?.getAttribute('href')`)
    await evaluate(`(__t.section('Recent tickets').querySelector('a[href^="/agents/"]').click(), true)`)
    await waitFor(`location.pathname === ${JSON.stringify(recentAgent)} && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'recent tickets agent')
    check('Overview recent tickets: agent name links to profile', true, recentAgent)
    await go('/tickets')
    const listAgent = await evaluate(`document.querySelector('main table a[href^="/agents/"]').getAttribute('href')`)
    await evaluate(`(document.querySelector('main table a[href^="/agents/"]').click(), true)`)
    await waitFor(`location.pathname === ${JSON.stringify(listAgent)} && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'ticket list agent')
    check('Ticket list: assignee links to agent profile', true)
    await go('/agents')
    await evaluate(`([...document.querySelectorAll('main nav[aria-label=Breadcrumb] a')].find(a => a.textContent === 'SupportDesk').click(), true)`)
    await waitFor(`location.pathname === '/' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'breadcrumb home')
    check('Agents breadcrumb returns to overview', true)
  })

  await step('List state kept when returning from a profile', async () => {
    await go('/customers?plan=Enterprise&sort=company')
    await evaluate(`(document.querySelector('main table tbody tr a').click(), true)`)
    await waitFor(`location.pathname.startsWith('/customers/CUS-') && document.querySelector('main')?.dataset.route === location.pathname && !document.querySelector('[data-loading]')`, 'open profile')
    await evaluate(`([...document.querySelectorAll('main nav[aria-label=Breadcrumb] a')].find(a => a.textContent === 'Customers').click(), true)`)
    await waitFor(`location.pathname === '/customers' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'back')
    check('Customer breadcrumb keeps directory filters', (await t.url()) === '/customers?plan=Enterprise&sort=company', await t.url())
  })

  await step('New records in ticket forms + dashboard updates', async () => {
    const dashboard = async () => {
      await go('/')
      return evaluate(`(() => {
        const card = (label) => [...document.querySelectorAll('main p')].find(p => p.textContent.trim() === label)?.parentElement.parentElement.querySelector('p.text-2xl')?.textContent
        const row = [...__t.section('Support agent workload').querySelectorAll('tr')].find(r => r.innerText.includes('Grace Lee'))
        return { total: card('Total tickets'), open: card('Open'), grace: Number(row?.querySelector('[role=meter]')?.getAttribute('aria-valuenow')) }
      })()`)
    }
    const before = await dashboard()

    // Create a customer, then open the global ticket form: the new customer must be selectable
    await go('/customers')
    await evaluate(`__t.click('Add customer', 'main button')`)
    await waitFor(`!!document.querySelector('#customer-form')`, 'customer form')
    await evaluate(`__t.set('#customer-name', 'Tomás Herrera')`)
    await evaluate(`__t.set('#customer-email', 'tomas.herrera@vantage.example')`)
    await evaluate(`__t.set('#customer-company', 'Vantage Freight')`)
    await evaluate(`(document.querySelector('button[form=customer-form]').click(), true)`)
    await waitFor(`!document.querySelector('#customer-form')`, 'customer saved')
    const customer = (await data()).customers.find((c) => c.email === 'tomas.herrera@vantage.example')
    await evaluate(`(document.querySelector('header button[aria-label="Create ticket"]').click(), true)`)
    await waitFor(`!!document.querySelector('#ticket-customer')`, 'ticket form')
    check('New customer appears in ticket form immediately', await evaluate(`[...document.querySelectorAll('#ticket-customer option')].some(o => o.value === '${customer.id}')`))
    await evaluate(`__t.set('#ticket-subject', 'Tracking page shows wrong ETA')`)
    await evaluate(`__t.set('#ticket-customer', '${customer.id}')`)
    await evaluate(`__t.set('#ticket-assignee', 'AGT-05')`)
    await evaluate(`__t.set('#ticket-description', 'Shipments created today show an ETA in the past.')`)
    await evaluate(`(document.querySelector('button[form=ticket-form]').click(), true)`)
    await waitFor(`!document.querySelector('#ticket-form')`, 'ticket saved')

    const after = await dashboard()
    check('Dashboard: total and open tickets increase', Number(after.total) === Number(before.total) + 1 && Number(after.open) === Number(before.open) + 1, `${before.total}→${after.total}, open ${before.open}→${after.open}`)
    check('Dashboard: agent workload reflects the new assignment', after.grace === before.grace + 1, `${before.grace}→${after.grace}`)

    // Bulk-assign from the agent profile also moves the dashboard
    await go('/agents/AGT-05')
    await evaluate(`__t.click('Assign tickets', 'main button')`)
    await waitFor(`!!document.querySelector('[role=dialog]')`, 'assign modal')
    await evaluate(`__t.click('All active (reassign)', '[role=dialog] button')`)
    await waitFor(`document.querySelectorAll('[role=dialog] input[type=checkbox]').length > 0`, 'candidates')
    await evaluate(`(document.querySelector('[role=dialog] input[type=checkbox]').click(), true)`)
    await evaluate(`__t.click('Assign 1 ticket', '[role=dialog] button')`)
    await waitFor(`!document.querySelector('[role=dialog]')`, 'assigned')
    const after2 = await dashboard()
    check('Dashboard: workload updates after assigning from agent profile', after2.grace === after.grace + 1, `${after.grace}→${after2.grace}`)

    await t.reload()
    check('Data persists after refresh', (await data()).customers.some((c) => c.id === customer.id))
  })
}
