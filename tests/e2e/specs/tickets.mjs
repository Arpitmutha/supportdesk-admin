// Phase 1–2 regression: dashboard, ticket list, CSV export and the full ticket lifecycle.
import { downloadCsv } from '../lib/download.mjs'

export default async function tickets(t) {
  const { check, step, evaluate, waitFor, go, data, url, sleep, send } = t
  const clearFilters = async () => {
    await evaluate(`__t.click('Clear filters')`)
    await waitFor(`location.search === ''`, 'filters cleared')
  }

  await t.resetData()

  await step('Seed data', async () => {
    const d = await data()
    check('Seed: 30 tickets, 15 customers, 6 agents', d.tickets.length === 30 && d.customers.length === 15 && d.agents.length === 6)
    check('Seed: conversation messages generated', d.messages.length > 20, `${d.messages.length} messages`)
    const kinds = new Set(d.messages.map((m) => m.kind))
    check('Seed: replies, customer messages and notes present', kinds.has('reply') && kinds.has('customer') && kinds.has('note'))
  })

  await step('Dashboard link', async () => {
    const first = await evaluate(`__t.section('Recent tickets').querySelector('a[href^="/tickets/"]').getAttribute('href')`)
    await evaluate(`(__t.section('Recent tickets').querySelector('a[href^="/tickets/"]').click(), true)`)
    await waitFor(`location.pathname.startsWith('/tickets/TKT') && document.querySelector('main')?.dataset.route === location.pathname && !document.querySelector('[data-loading]')`, 'detail url')
    check('Dashboard recent ticket opens detail page', (await url()) === first, first)
    await go('/')
    await evaluate(`(__t.section('Recent tickets').querySelectorAll('tbody tr')[1].querySelector('td:nth-child(2)').click(), true)`)
    await waitFor(`location.pathname.startsWith('/tickets/TKT') && document.querySelector('main')?.dataset.route === location.pathname && !document.querySelector('[data-loading]')`, 'row click url')
    check('Dashboard row click navigates', (await url()).startsWith('/tickets/TKT'))
  })

  await step('Listing', async () => {
    await go('/tickets')
    check('List: first page shows 10 rows', (await evaluate('__t.rows()')) === 10)
    check('List: pagination summary', (await evaluate('__t.text()')).includes('1–10 of 30'))

    await evaluate(`__t.set('#ticket-search', 'TKT-1005')`)
    await waitFor(`__t.rows() === 1`, 'search by id')
    check('Search by ticket ID', true)
    check('Search persisted in URL', (await url()).includes('q=TKT-1005'))

    await evaluate(`__t.set('#ticket-search', 'webhook')`)
    await waitFor(`__t.rows() === 1`, 'search by subject')
    check('Search by subject (case-insensitive)', true)

    const d = await data()
    const kabir = d.customers.find((c) => c.name.startsWith('Kabir')).id
    const expected = d.tickets.filter((x) => x.customerId === kabir).length
    await evaluate(`__t.set('#ticket-search', 'Kabir')`)
    await waitFor(`__t.rows() === ${expected}`, 'search by customer')
    check('Search by customer name', true, `${expected} tickets`)

    await evaluate(`__t.set('#ticket-search', 'zzzz-no-match')`)
    await waitFor(`__t.text().includes('No tickets match these filters')`, 'empty state')
    check('Empty state for no matches', true)
    await clearFilters()
    await waitFor(`__t.rows() === 10`, 'clear filters')
    check('Clear filters resets list', (await url()) === '/tickets')

    const urgent = d.tickets.filter((x) => x.priority === 'urgent').length
    await evaluate(`__t.set('#filter-priority', 'urgent')`)
    await waitFor(`__t.rows() === ${urgent}`, 'priority filter')
    check('Filter by priority', true, `${urgent} urgent`)
    const billingUrgent = d.tickets.filter((x) => x.priority === 'urgent' && x.category === 'Billing').length
    await evaluate(`__t.set('#filter-category', 'Billing')`)
    await waitFor(`__t.rows() === ${billingUrgent} || (${billingUrgent} === 0 && __t.text().includes('No tickets match'))`, 'combined filter')
    check('Combined priority + category filter', true, `${billingUrgent}`)
    await clearFilters()

    const unassigned = d.tickets.filter((x) => !x.assigneeId).length
    await evaluate(`__t.set('#filter-assignee', 'unassigned')`)
    await waitFor(`__t.rows() === ${unassigned}`, 'unassigned filter')
    check('Filter by agent: Unassigned', true, `${unassigned}`)
    const neha = d.agents.find((a) => a.name === 'Neha Sharma').id
    const nehaCount = d.tickets.filter((x) => x.assigneeId === neha).length
    await evaluate(`__t.set('#filter-assignee', '${neha}')`)
    await waitFor(`__t.rows() === ${Math.min(10, nehaCount)}`, 'agent filter')
    check('Filter by agent: Neha Sharma', true, `${nehaCount}`)
    await clearFilters()

    const resolved = d.tickets.filter((x) => x.status === 'resolved').length
    await evaluate(`__t.click('Resolved', '[role=tab]')`)
    await waitFor(`location.search.includes('status=resolved')`, 'status tab')
    const allResolved = await evaluate(`[...document.querySelectorAll('main table tbody tr')].every(r => r.innerText.includes('Resolved'))`)
    check('Status tab filters to Resolved', allResolved && (await evaluate('__t.rows()')) === Math.min(10, resolved), `${resolved} resolved`)
    await evaluate(`__t.click('All tickets', '[role=tab]')`)
    await waitFor(`!location.search.includes('status=')`, 'all tab')

    const sortBy = (label) => `([...document.querySelectorAll('main thead button')].find(b => b.textContent.includes('${label}')).click(), true)`
    await evaluate(sortBy('Priority'))
    await waitFor(`location.search.includes('sort=priority')`, 'sort priority')
    const firstPriority = await evaluate(`document.querySelector('main table tbody tr td:nth-child(3)').innerText.trim()`)
    check('Sort by priority (desc) → Urgent first', firstPriority === 'Urgent', firstPriority)
    await evaluate(sortBy('Priority'))
    await waitFor(`location.search.includes('dir=asc')`, 'sort asc')
    const firstAsc = await evaluate(`document.querySelector('main table tbody tr td:nth-child(3)').innerText.trim()`)
    check('Sort toggles to ascending → Low first', firstAsc === 'Low', firstAsc)
    const ariaSort = await evaluate(`[...document.querySelectorAll('main thead th')].find(th => th.textContent.includes('Priority')).getAttribute('aria-sort')`)
    check('Sorted column exposes aria-sort', ariaSort === 'ascending', ariaSort)
    await evaluate(sortBy('Ticket'))
    await waitFor(`location.search.includes('sort=subject')`, 'sort subject')
    const subjects = await evaluate(`[...document.querySelectorAll('main table tbody tr td:first-child a')].map(a => a.textContent)`)
    check('Sort by subject A→Z', subjects.every((s, i) => i === 0 || subjects[i - 1].localeCompare(s) <= 0))

    await go('/tickets')
    await evaluate(`(document.querySelector('nav[aria-label=Pagination] button[aria-label="Next page"]').click(), true)`)
    await waitFor(`__t.text().includes('11–20 of 30')`, 'page 2')
    check('Pagination: next page', (await url()).includes('page=2'))
    await evaluate(`__t.click('3', 'nav[aria-label=Pagination] button')`)
    await waitFor(`__t.text().includes('21–30 of 30')`, 'page 3')
    check('Pagination: page number button', true)
    check('Pagination: next disabled on last page', await evaluate(`document.querySelector('button[aria-label="Next page"]').disabled`))
    await evaluate(`__t.set('select[aria-label="Rows per page"]', '25')`)
    await waitFor(`__t.text().includes('1–25 of 30')`, 'page size')
    check('Pagination: rows per page resets to page 1', !(await url()).includes('page='))
  })

  await step('CSV export', async () => {
    await go('/tickets?priority=high')
    const high = (await data()).tickets.filter((x) => x.priority === 'high').length
    const csv = await downloadCsv(t, 'Export CSV')
    check('Export CSV downloads a file', !!csv, csv?.name)
    if (csv) {
      check('CSV has header + one row per filtered ticket', csv.lines.length === high + 1, `${csv.lines.length - 1} rows, expected ${high}`)
      check('CSV header columns', csv.lines[0].startsWith('Ticket ID,Subject,Status,Priority'))
      check('CSV only contains filtered (High) tickets', csv.lines.slice(1).every((l) => l.includes(',High,')))
    }
    check('Export shows confirmation toast', (await evaluate('__t.toast()')).includes('Exported'))
  })

  let newId
  await step('Create ticket', async () => {
    await go('/tickets')
    const before = await data()
    await evaluate(`__t.click('Create ticket', 'main button')`)
    await waitFor(`!!document.querySelector('#ticket-form')`, 'form open')
    await evaluate(`(document.querySelector('button[form=ticket-form]').click(), true)`)
    await waitFor(`document.querySelectorAll('#ticket-form [id$=-error]').length === 3`, 'validation errors')
    check('Create: empty submit shows 3 validation errors', true)
    check('Create: invalid submit saves nothing', (await data()).tickets.length === before.tickets.length)

    // Real keystrokes: focus must stay in the field across re-renders.
    await evaluate(`(document.querySelector('#ticket-description').focus(), true)`)
    await send('Input.insertText', { text: 'Customer cannot ' })
    await send('Input.insertText', { text: 'download invoices from the billing page.' })
    const focus = await evaluate(`({ id: document.activeElement.id, value: document.querySelector('#ticket-description').value })`)
    check('Create: typing keeps focus in the field being edited', focus.id === 'ticket-description' && focus.value.includes('billing page'), focus.id)

    await evaluate(`__t.set('#ticket-subject', 'Invoice PDF download fails')`)
    await evaluate(`__t.set('#ticket-customer', 'CUS-004')`)
    await evaluate(`__t.set('#ticket-assignee', 'AGT-03')`)
    await evaluate(`__t.set('#ticket-priority', 'high')`)
    await evaluate(`__t.set('#ticket-category', 'Billing')`)
    await evaluate(`__t.set('#ticket-channel', 'chat')`)
    await waitFor(`document.querySelectorAll('#ticket-form [id$=-error]').length === 0`, 'errors clear')
    check('Create: errors clear once fields are valid', true)
    await evaluate(`(document.querySelector('button[form=ticket-form]').click(), true)`)
    await waitFor(`!document.querySelector('#ticket-form')`, 'form closes')
    const d = await data()
    const created = d.tickets.find((x) => x.subject === 'Invoice PDF download fails')
    newId = created?.id
    check('Create: ticket saved to localStorage', created?.id === 'TKT-1031', created?.id)
    check(
      'Create: fields stored correctly',
      created && created.status === 'open' && created.assigneeId === 'AGT-03' && created.priority === 'high' && created.category === 'Billing' && created.channel === 'chat' && created.customerId === 'CUS-004',
    )
    check('Create: activity logged (created + assigned)', d.activities.filter((a) => a.ticketId === newId).length === 2)
    const toast = await evaluate('__t.toast()')
    check('Create: toast with "View ticket"', toast.includes(newId) && toast.includes('View ticket'), toast.replace(/\n/g, ' '))
    await evaluate(`__t.click('View ticket', '[role=status] a')`)
    await waitFor(`location.pathname === '/tickets/${newId}' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'toast link')
    check('Create: toast link opens the new ticket', true)
  })

  const dashboardNumbers = async () => {
    await go('/')
    return evaluate(`(() => {
      const card = (label) => [...document.querySelectorAll('main p')].find(p => p.textContent.trim() === label)?.parentElement.parentElement.querySelector('p.text-2xl')?.textContent
      const aisha = [...document.querySelectorAll('main tr')].find(r => r.innerText.includes('Aisha Khan') && r.innerText.includes('Billing & Accounts'))
      return { total: card('Total tickets'), resolved: card('Resolved'), aisha: aisha?.querySelector('[role=meter]')?.getAttribute('aria-valuenow') }
    })()`)
  }
  const stats1 = await dashboardNumbers()
  check('Dashboard: total tickets now 31', stats1.total === '31', JSON.stringify(stats1))

  await step('Detail actions', async () => {
    await go(`/tickets/${newId}`)
    const text = await evaluate('__t.text()')
    check('Detail: shows subject, customer info and description', text.includes('Invoice PDF download fails') && text.includes('Daniel Okafor') && text.includes('Brightwell Retail') && text.includes('download invoices'))
    check('Detail: shows created and updated timestamps', text.includes('Created') && text.includes('Last updated'))
    check('Detail: demo disclaimer visible', text.includes('no email or message is sent'))

    const ticket = (field) => `__t.data().tickets.find(t => t.id === '${newId}').${field}`
    await evaluate(`__t.set('#prop-assignee', 'AGT-01')`)
    await waitFor(`${ticket('assigneeId')} === 'AGT-01'`, 'reassign')
    const act = (await data()).activities.find((a) => a.ticketId === newId && a.type === 'ticket_assigned' && a.message.includes('reassigned'))
    check('Reassign agent saves and logs activity', !!act, act?.message)
    await evaluate(`__t.set('#prop-assignee', '')`)
    await waitFor(`${ticket('assigneeId')} === null`, 'unassign')
    await evaluate(`__t.set('#prop-assignee', 'AGT-03')`)
    await waitFor(`${ticket('assigneeId')} === 'AGT-03'`, 'assign')
    check('Unassign and assign again', true)

    await evaluate(`__t.set('#prop-priority', 'urgent')`)
    await waitFor(`${ticket('priority')} === 'urgent'`, 'priority')
    check('Update priority', (await data()).activities.some((a) => a.ticketId === newId && a.type === 'priority_changed' && a.message.includes('High to Urgent')))
    await evaluate(`__t.set('#prop-status', 'in_progress')`)
    await waitFor(`${ticket('status')} === 'in_progress'`, 'status')
    check('Update status to In Progress', true)
    const timeline = await evaluate(`[...document.querySelectorAll('main section')].find(s => s.innerText.includes('Activity timeline')).innerText`)
    check('Activity timeline shows the changes', timeline.includes('changed priority') && timeline.includes('In Progress') && timeline.includes('reassigned'))

    const submit = (label) => `([...document.querySelectorAll('form button[type=submit]')].find(b => b.textContent.includes('${label}')).click(), true)`
    await evaluate(submit('Save reply'))
    await waitFor(`__t.text().includes('Write a reply before saving.')`, 'reply validation')
    check('Reply: empty reply is rejected', true)
    await evaluate(`__t.set('#composer-body', 'Hi Daniel, we have reproduced the issue and a fix is in progress.')`)
    await evaluate(submit('Save reply'))
    await waitFor(`__t.data().messages.some(m => m.ticketId === '${newId}' && m.kind === 'reply')`, 'reply saved')
    check('Reply saved as local record', true)
    check('Reply labelled as demo record in UI', (await evaluate('__t.text()')).includes('Local demo record · not sent'))
    check('Composer cleared after save', (await evaluate(`document.querySelector('#composer-body').value`)) === '')

    await evaluate(`__t.click('Internal note', '[role=tab]')`)
    await evaluate(`__t.set('#composer-body', 'Finance confirmed the PDF service outage.')`)
    await evaluate(submit('Add internal note'))
    await waitFor(`__t.data().messages.some(m => m.ticketId === '${newId}' && m.kind === 'note')`, 'note saved')
    check('Internal note saved', true)
    await evaluate(`([...document.querySelectorAll('main button[aria-pressed]')].find(b => b.textContent.includes('Internal notes')).click(), true)`)
    await sleep(100)
    const notesView = await evaluate(`[...document.querySelectorAll('main section')].find(s => s.innerText.includes('Conversation history')).innerText`)
    check('Notes filter shows only notes', notesView.includes('Finance confirmed') && !notesView.includes('we have reproduced'))

    await evaluate(`__t.click('Resolve', 'main button')`)
    await waitFor(`${ticket('status')} === 'resolved'`, 'resolve')
    check('Resolve sets status and resolvedAt', !!(await data()).tickets.find((x) => x.id === newId).resolvedAt)
    check('Resolve button becomes Reopen', await evaluate(`!!__t.byText('Reopen', 'main button')`))
  })

  const stats2 = await dashboardNumbers()
  check('Dashboard: resolved count +1 after resolve', Number(stats2.resolved) === Number(stats1.resolved) + 1, `${stats1.resolved} → ${stats2.resolved}`)
  check('Agent workload: Aisha active load drops after resolve', Number(stats2.aisha) === Number(stats1.aisha) - 1, `${stats1.aisha} → ${stats2.aisha}`)

  await step('Reopen + edit', async () => {
    await go(`/tickets/${newId}`)
    await evaluate(`__t.click('Reopen', 'main button')`)
    await waitFor(`__t.data().tickets.find(t => t.id === '${newId}').status === 'open'`, 'reopen')
    check('Reopen sets Open and clears resolvedAt', (await data()).tickets.find((x) => x.id === newId).resolvedAt === null)
    check('Reopen logged', (await data()).activities.some((a) => a.ticketId === newId && a.type === 'ticket_reopened'))

    await evaluate(`__t.click('Edit', 'main button')`)
    await waitFor(`!!document.querySelector('#ticket-form')`, 'edit form')
    check('Edit form is prefilled', (await evaluate(`document.querySelector('#ticket-subject').value`)) === 'Invoice PDF download fails')
    await evaluate(`__t.set('#ticket-subject', 'abc')`)
    await evaluate(`(document.querySelector('button[form=ticket-form]').click(), true)`)
    await waitFor(`!!document.querySelector('#ticket-subject-error')`, 'edit validation')
    check('Edit validates input', true)
    await evaluate(`__t.set('#ticket-subject', 'Invoice PDF download fails for all users')`)
    await evaluate(`__t.set('#ticket-category', 'Technical')`)
    await evaluate(`(document.querySelector('button[form=ticket-form]').click(), true)`)
    await waitFor(`__t.data().tickets.find(t => t.id === '${newId}').subject === 'Invoice PDF download fails for all users'`, 'edit saved')
    const edited = (await data()).activities.find((a) => a.ticketId === newId && a.type === 'ticket_updated')
    check('Edit saves and logs fields changed', edited?.message.includes('subject and category'), edited?.message)
    check('Edit updates page title', (await evaluate(`document.querySelector('main h1').textContent`)) === 'Invoice PDF download fails for all users')
  })

  await step('Persistence', async () => {
    await t.reload()
    check('Ticket changes persist after reload', (await evaluate(`document.querySelector('main h1').textContent`)) === 'Invoice PDF download fails for all users')
  })

  await step('Delete', async () => {
    await go(`/tickets/${newId}`)
    await evaluate(`__t.click('Delete', 'main button')`)
    await waitFor(`__t.dialog().includes('Delete ${newId}?')`, 'confirm dialog')
    check('Delete asks for confirmation', true)
    await evaluate(`__t.click('Cancel', '[role=dialog] button')`)
    await waitFor(`!document.querySelector('[role=dialog]')`, 'dialog closes')
    check('Cancel keeps the ticket', (await data()).tickets.some((x) => x.id === newId))
    await evaluate(`__t.click('Delete', 'main button')`)
    await waitFor(`!!document.querySelector('[role=dialog]')`, 'dialog again')
    await evaluate(`__t.click('Delete ticket', '[role=dialog] button')`)
    await waitFor(`location.pathname === '/tickets' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'redirect after delete')
    const d = await data()
    check('Delete removes ticket', !d.tickets.some((x) => x.id === newId))
    check('Delete removes its messages', !d.messages.some((m) => m.ticketId === newId))
    check('Delete leaves one audit entry', d.activities.filter((a) => a.ticketId === newId).length === 1 && d.activities.some((a) => a.type === 'ticket_deleted'))
    await go(`/tickets/${newId}`)
    check('Deleted ticket URL shows not-found state', (await evaluate('__t.text()')).includes('does not exist'))
    await go('/')
    const feed = await evaluate(`[...document.querySelectorAll('main section')].find(s => s.innerText.includes('Recent activity')).innerHTML`)
    check('Deleted ticket is not linked in activity feed', feed.includes('deleted') && !feed.includes(`href="/tickets/${newId}"`))
    check('Dashboard: total back to 30 after delete', (await dashboardNumbers()).total === '30')
  })

  await step('Global search (tickets)', async () => {
    await go('/')
    await evaluate(`__t.set('#global-search', 'webhook')`)
    await waitFor(`!!document.querySelector('header a[href="/tickets/TKT-1008"]')`, 'search result')
    await evaluate(`(document.querySelector('header a[href="/tickets/TKT-1008"]').click(), true)`)
    await waitFor(`location.pathname === '/tickets/TKT-1008' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'search nav')
    check('Global search result opens ticket', true)
    check('Search box cleared after navigation', (await evaluate(`document.querySelector('#global-search').value`)) === '')
    await evaluate(`__t.set('#global-search', 'billing')`)
    await waitFor(`!!__t.byText('matching tickets', 'header a')`, 'view all')
    await evaluate(`__t.click('matching tickets', 'header a')`)
    await waitFor(`location.pathname === '/tickets' && location.search.includes('q=billing') && !!document.querySelector('#ticket-search') && document.querySelector('main')?.dataset.route === location.pathname && !document.querySelector('[data-loading]')`, 'view all nav')
    check('Global search "View all" opens filtered list', (await evaluate(`document.querySelector('#ticket-search').value`)) === 'billing')
    await go('/tickets/TKT-1016')
    const conv = await evaluate(`[...document.querySelectorAll('main section')].find(s => s.innerText.includes('Conversation history')).innerText`)
    check('Seeded ticket shows conversation + internal note', conv.includes('Support reply') && conv.includes('Internal note'))
  })

  await step('List state', async () => {
    await go('/tickets?priority=urgent&sort=updated')
    await evaluate(`(document.querySelector('main table tbody tr a').click(), true)`)
    await waitFor(`location.pathname.startsWith('/tickets/TKT') && document.querySelector('main')?.dataset.route === location.pathname && !document.querySelector('[data-loading]')`, 'open from list')
    await evaluate(`([...document.querySelectorAll('main nav[aria-label=Breadcrumb] a')].find(a => a.textContent === 'Tickets').click(), true)`)
    await waitFor(`location.pathname === '/tickets' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'back to list')
    check('Breadcrumb returns to list with filters kept', (await url()) === '/tickets?priority=urgent&sort=updated', await url())
  })

  await step('Reset', async () => {
    await go('/tickets/TKT-1001')
    await evaluate(`__t.set('#prop-priority', 'low')`)
    await evaluate(`(document.querySelector('button[aria-label="Open profile menu"]').click(), true)`)
    await evaluate(`__t.click('Reset demo data', '[role=menuitem]')`)
    await waitFor(`!!document.querySelector('[role=dialog]')`, 'reset dialog')
    await evaluate(`__t.click('Reset data', '[role=dialog] button')`)
    await waitFor(`location.pathname === '/' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'reset redirect')
    const d = await data()
    check('Reset demo data restores seed (via confirm dialog)', d.tickets.find((x) => x.id === 'TKT-1001').priority === 'high' && d.tickets.length === 30)
  })
}
