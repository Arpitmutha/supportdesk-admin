// Phase 3: customer directory, profile, validation, ticket creation and deletion rules.
import { downloadCsv } from '../lib/download.mjs'

const ACTIVE = ['open', 'in_progress']

export default async function customers(t) {
  const { check, step, evaluate, waitFor, go, data, url } = t
  const submitForm = `(document.querySelector('button[form=customer-form]').click(), true)`
  const errorsShown = `[...document.querySelectorAll('#customer-form [id$=-error]')].map(e => e.id)`

  await t.resetData()

  await step('Navigation', async () => {
    const labels = await evaluate(`[...document.querySelectorAll('aside nav a')].map(a => a.textContent.trim())`)
    const item = (name) => labels.find((l) => l.startsWith(name)) ?? ''
    check('Sidebar: Customers has no "Soon" badge', item('Customers') && !item('Customers').includes('Soon'), item('Customers'))
    check('Sidebar: Support Agents has no "Soon" badge', item('Support Agents') && !item('Support Agents').includes('Soon'), item('Support Agents'))
    check('Sidebar: no module is marked "Soon"', new Set(labels).size === 6 && labels.every((l) => !l.includes('Soon')), labels.join('|'))
  })

  await step('Directory', async () => {
    await go('/customers')
    const d = await data()
    const withActive = new Set(d.tickets.filter((x) => ACTIVE.includes(x.status)).map((x) => x.customerId)).size
    const withResolved = new Set(d.tickets.filter((x) => !ACTIVE.includes(x.status)).map((x) => x.customerId)).size
    check('Metric: total customers', (await evaluate(`__t.metric('Total customers')`)) === String(d.customers.length))
    check('Metric: customers with active tickets', (await evaluate(`__t.metric('With active tickets')`)) === String(withActive), `${withActive}`)
    check('Metric: customers with resolved tickets', (await evaluate(`__t.metric('With resolved tickets')`)) === String(withResolved), `${withResolved}`)
    check('Table: first page shows 10 rows of 15', (await evaluate('__t.rows()')) === 10 && (await evaluate('__t.text()')).includes('1–10 of 15'))
    const headers = await evaluate(`[...document.querySelectorAll('main thead th')].map(th => th.textContent.trim())`)
    check('Table columns: customer, company, email, plan, tickets, active, registered', ['Customer', 'Company', 'Email', 'Plan', 'Tickets', 'Active', 'Registered'].every((h) => headers.some((x) => x.startsWith(h))), headers.join('|'))

    const target = d.customers[2]
    for (const [label, term] of [
      ['customer ID', target.id],
      ['name', target.name.split(' ')[0]],
      ['email', target.email.split('@')[0]],
      ['company', target.company],
    ]) {
      await evaluate(`__t.set('#customer-search', ${JSON.stringify(term)})`)
      await waitFor(`location.search.includes('q=') && __t.rows() >= 1 && [...document.querySelectorAll('main table tbody tr')].some(r => r.innerText.includes(${JSON.stringify(target.id)}))`, `search ${label}`)
      check(`Search by ${label}`, true, term)
    }
    await evaluate(`__t.set('#customer-search', 'zzzz-nobody')`)
    await waitFor(`__t.text().includes('No customers match these filters')`, 'empty search')
    check('Empty state when nothing matches', true)
    await evaluate(`__t.click('Clear filters')`)
    await waitFor(`location.search === '' && __t.rows() === 10`, 'cleared')

    const enterprise = d.customers.filter((c) => c.plan === 'Enterprise').length
    await evaluate(`__t.set('#filter-plan', 'Enterprise')`)
    await waitFor(`__t.rows() === ${Math.min(enterprise, 10)}`, 'plan filter')
    check('Filter by plan', true, `${enterprise} Enterprise`)
    await evaluate(`__t.set('#filter-plan', 'all')`)
    await evaluate(`__t.set('#filter-activity', 'active')`)
    await waitFor(`location.search.includes('activity=active') && __t.text().includes('of ${withActive}') || __t.rows() === ${withActive}`, 'activity filter')
    check('Filter by support activity (active tickets)', true, `${withActive}`)
    await evaluate(`__t.click('Clear filters')`)
    await waitFor(`location.search === ''`, 'cleared again')

    await evaluate(`([...document.querySelectorAll('main thead button')].find(b => b.textContent.includes('Tickets')).click(), true)`)
    await waitFor(`location.search.includes('sort=total')`, 'sort by tickets')
    const counts = await evaluate(`[...document.querySelectorAll('main table tbody tr td:nth-child(5)')].map(td => Number(td.textContent))`)
    check('Sort by total tickets (desc)', counts.every((n, i) => i === 0 || counts[i - 1] >= n), counts.join(','))
    await evaluate(`(document.querySelector('nav[aria-label=Pagination] button[aria-label="Next page"]').click(), true)`)
    await waitFor(`__t.text().includes('11–15 of 15')`, 'page 2')
    check('Pagination keeps sort', (await url()).includes('sort=total') && (await url()).includes('page=2'))

    await go('/customers?plan=Growth')
    const growth = d.customers.filter((c) => c.plan === 'Growth').length
    const csv = await downloadCsv(t, 'Export CSV')
    check('CSV export downloads filtered customers', csv?.lines.length === growth + 1, `${(csv?.lines.length ?? 1) - 1} rows, expected ${growth}`)
    check('CSV header', csv?.lines[0].startsWith('Customer ID,Name'), csv?.lines[0])
  })

  let newId
  const email = 'priya.raman@lumenhealth.example'
  await step('Create customer', async () => {
    await go('/customers')
    const before = await data()
    await evaluate(`__t.click('Add customer', 'main button')`)
    await waitFor(`!!document.querySelector('#customer-form')`, 'form open')
    await evaluate(submitForm)
    await waitFor(`${errorsShown}.length >= 3`, 'required errors')
    const errs = await evaluate(errorsShown)
    check('Create: required name, email and company validated', ['customer-name-error', 'customer-email-error', 'customer-company-error'].every((e) => errs.includes(e)), errs.join(','))
    check('Create: invalid fields are marked aria-invalid', await evaluate(`document.querySelector('#customer-email').getAttribute('aria-invalid') === 'true'`))

    await evaluate(`__t.set('#customer-name', 'Priya Raman')`)
    await evaluate(`__t.set('#customer-company', 'Lumen Health')`)
    await evaluate(`__t.set('#customer-email', 'not-an-email')`)
    await evaluate(submitForm)
    await waitFor(`!!document.querySelector('#customer-email-error')`, 'email format')
    check('Create: email format validated', (await evaluate(`document.querySelector('#customer-email-error').textContent`)).length > 0)

    const existing = before.customers[0]
    await evaluate(`__t.set('#customer-email', ${JSON.stringify('  ' + existing.email.toUpperCase() + ' ')})`)
    await evaluate(submitForm)
    await waitFor(`(document.querySelector('#customer-email-error')?.textContent ?? '').includes('already belongs')`, 'duplicate email')
    const dupMsg = await evaluate(`document.querySelector('#customer-email-error').textContent`)
    check('Create: duplicate email rejected (case/space-insensitive)', dupMsg.includes(existing.id), dupMsg)

    await evaluate(`__t.set('#customer-phone', 'call me')`)
    await evaluate(`__t.set('#customer-email', '${email}')`)
    await evaluate(submitForm)
    await waitFor(`!!document.querySelector('#customer-phone-error')`, 'phone validation')
    check('Create: phone number validated', true)
    check('Create: nothing saved while invalid', (await data()).customers.length === before.customers.length)

    await evaluate(`__t.set('#customer-phone', '+1 555 0142')`)
    await evaluate(`__t.set('#customer-title', 'Head of Operations')`)
    await evaluate(`__t.set('#customer-plan', 'Growth')`)
    await evaluate(submitForm)
    await waitFor(`!document.querySelector('#customer-form')`, 'form closes')
    const d = await data()
    const created = d.customers.find((c) => c.email === email)
    newId = created?.id
    check('Create: customer saved with next ID', newId === 'CUS-016', newId)
    check('Create: fields stored (optional location empty → null)', created?.plan === 'Growth' && created?.phone === '+1 555 0142' && created?.jobTitle === 'Head of Operations' && created?.location === null)
    check('Create: total customers metric updates', (await evaluate(`__t.metric('Total customers')`)) === '16')
    check('Create: toast offers "View profile"', (await evaluate('__t.toast()')).includes('View profile'))
    await evaluate(`__t.click('View profile', '[role=status] a')`)
    await waitFor(`location.pathname === '/customers/${newId}' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'profile opens')
    check('Create: toast link opens the profile', true)
  })

  await step('Profile', async () => {
    await go(`/customers/${newId}`)
    const text = await evaluate('__t.text()')
    check('Profile: name, company, email, phone and plan shown', ['Priya Raman', 'Lumen Health', email, '+1 555 0142', 'Growth', 'Head of Operations'].every((s) => text.includes(s)))
    check('Profile: missing location shows "Not provided"', text.includes('Not provided'))
    check('Profile: registration date shown', text.includes('Registered') || text.includes('Customer since'))
    check('Profile: empty metrics explained', text.includes('No resolved tickets yet') && text.includes('No ratings yet'))
    check('Profile: no tickets yet empty state', (await evaluate(`__t.metric('Total tickets')`)) === '0')
    check('Profile: document title uses customer name', (await evaluate('document.title')).startsWith('Priya Raman'))

    const seeded = (await data()).customers[0]
    await go(`/customers/${seeded.id}`)
    const d = await data()
    const tickets = d.tickets.filter((x) => x.customerId === seeded.id)
    const active = tickets.filter((x) => ACTIVE.includes(x.status)).length
    check('Seeded profile: ticket metrics match data', (await evaluate(`__t.metric('Total tickets')`)) === String(tickets.length) && (await evaluate(`__t.metric('Active')`)) === String(active), `${tickets.length} total, ${active} active`)
    await evaluate(`([...document.querySelectorAll('main button[aria-pressed]')].find(b => b.textContent.startsWith('All')).click(), true)`)
    await waitFor(`__t.section('Support history').querySelectorAll('tbody tr').length === ${tickets.length} || __t.section('Support history').querySelectorAll('li').length >= ${tickets.length}`, 'history all')
    check('Support history lists every ticket', true)
    const link = await evaluate(`__t.section('Support history').querySelector('a[href^="/tickets/"]').getAttribute('href')`)
    await evaluate(`(__t.section('Support history').querySelector('a[href^="/tickets/"]').click(), true)`)
    await waitFor(`location.pathname === ${JSON.stringify(link)} && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'ticket from profile')
    check('Profile ticket links open ticket details', true, link)
    const rated = tickets.filter((x) => x.satisfaction != null).length
    await go(`/customers/${seeded.id}`)
    const sat = await evaluate(`__t.section('Satisfaction history')?.innerText ?? ''`)
    check('Satisfaction history shown when ratings exist', rated === 0 ? sat.includes('No') : (await evaluate(`__t.section('Satisfaction history').querySelectorAll('[role=img]').length`)) === rated, `${rated} ratings`)
    check('Recent support activity listed', (await evaluate(`__t.section('Recent support activity')?.innerText.length ?? 0`)) > 40)
  })

  await step('Edit customer', async () => {
    await go(`/customers/${newId}`)
    await evaluate(`__t.click('Edit', 'main button')`)
    await waitFor(`document.querySelector('#customer-name')?.value === 'Priya Raman'`, 'edit prefilled')
    check('Edit: form prefilled', true)
    const other = (await data()).customers[1]
    await evaluate(`__t.set('#customer-email', ${JSON.stringify(other.email)})`)
    await evaluate(submitForm)
    await waitFor(`(document.querySelector('#customer-email-error')?.textContent ?? '').includes('${other.id}')`, 'dup on edit')
    check('Edit: duplicate email rejected', true)
    await evaluate(`__t.set('#customer-email', '${email}')`)
    await evaluate(`__t.set('#customer-plan', 'Enterprise')`)
    await evaluate(`__t.set('#customer-location', 'Pune, India')`)
    await evaluate(submitForm)
    await waitFor(`__t.data().customers.find(c => c.id === '${newId}').plan === 'Enterprise'`, 'edit saved')
    check('Edit: keeping own email is allowed and changes save', (await data()).customers.find((c) => c.id === newId).location === 'Pune, India')
    await t.reload()
    check('Edit persists after reload', (await evaluate('__t.text()')).includes('Pune, India') && (await evaluate('__t.text()')).includes('Enterprise'))
  })

  let ticketId
  await step('Ticket from profile', async () => {
    await go(`/customers/${newId}`)
    await evaluate(`__t.click('New ticket', 'main button')`)
    await waitFor(`!!document.querySelector('#ticket-form')`, 'ticket form')
    check('New ticket: customer preselected', (await evaluate(`document.querySelector('#ticket-customer').value`)) === newId)
    await evaluate(`__t.set('#ticket-subject', 'Cannot export patient report')`)
    await evaluate(`__t.set('#ticket-description', 'The export button spins and never finishes for large reports.')`)
    await evaluate(`__t.set('#ticket-assignee', 'AGT-01')`)
    await evaluate(`(document.querySelector('button[form=ticket-form]').click(), true)`)
    await waitFor(`!document.querySelector('#ticket-form')`, 'ticket saved')
    const created = (await data()).tickets.find((x) => x.subject === 'Cannot export patient report')
    ticketId = created?.id
    check('New ticket: saved for this customer', created?.customerId === newId, ticketId)
    await waitFor(`__t.metric('Total tickets') === '1' && __t.metric('Active') === '1'`, 'metrics update')
    check('New ticket: profile metrics and history update', (await evaluate(`__t.section('Support history').innerText`)).includes('Cannot export patient report'))
  })

  await step('Delete restrictions', async () => {
    await go(`/customers/${newId}`)
    await evaluate(`__t.click('Delete', 'main button')`)
    await waitFor(`__t.dialog().includes('can’t be deleted')`, 'blocked dialog')
    const msg = await evaluate('__t.dialog()')
    check('Delete blocked while tickets exist, with explanation', msg.includes('1 ticket') || msg.includes('ticket'), msg.split('\n').slice(0, 3).join(' / '))
    check('Blocked dialog offers no delete button', !(await evaluate(`!!__t.byText('Delete customer', '[role=dialog] button')`)))
    await evaluate(`__t.click('View their tickets', '[role=dialog] button')`)
    await waitFor(`location.pathname === '/tickets' && location.search.includes('q=') && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'view tickets')
    check('"View their tickets" opens the filtered ticket list', (await evaluate('__t.rows()')) === 1)
    check('Customer still exists', (await data()).customers.some((c) => c.id === newId))

    // Remove the ticket, then delete is allowed
    await go(`/tickets/${ticketId}`)
    await evaluate(`__t.click('Delete', 'main button')`)
    await waitFor(`!!document.querySelector('[role=dialog]')`, 'ticket delete dialog')
    await evaluate(`__t.click('Delete ticket', '[role=dialog] button')`)
    await waitFor(`location.pathname === '/tickets' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'ticket deleted')
    await go(`/customers/${newId}`)
    await evaluate(`__t.click('Delete', 'main button')`)
    await waitFor(`__t.dialog().includes('Delete Priya Raman?')`, 'confirm dialog')
    check('Delete asks for confirmation once no tickets remain', true)
    await evaluate(`__t.click('Cancel', '[role=dialog] button')`)
    await waitFor(`!document.querySelector('[role=dialog]')`, 'cancel')
    check('Cancel keeps the customer', (await data()).customers.some((c) => c.id === newId))
    await evaluate(`__t.click('Delete', 'main button')`)
    await waitFor(`!!document.querySelector('[role=dialog]')`, 'dialog again')
    await evaluate(`__t.click('Delete customer', '[role=dialog] button')`)
    await waitFor(`location.pathname === '/customers' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'redirect')
    check('Delete removes the customer and returns to the directory', !(await data()).customers.some((c) => c.id === newId))
    check('Directory total back to 15', (await evaluate(`__t.metric('Total customers')`)) === '15')
    await go(`/customers/${newId}`)
    check('Deleted customer URL shows not-found state', (await evaluate('__t.text()')).includes('does not exist'))
  })
}
