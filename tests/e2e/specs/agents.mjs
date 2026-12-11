// Phase 3: agent directory, profile, availability/capacity, assignment and deletion rules.
const ACTIVE = ['open', 'in_progress']

function workload(d) {
  return d.agents.map((a) => {
    const active = d.tickets.filter((x) => x.assigneeId === a.id && ACTIVE.includes(x.status)).length
    return { ...a, active, available: a.availability === 'online' && active < a.capacity, atCapacity: active >= a.capacity }
  })
}

export default async function agents(t) {
  const { check, step, evaluate, waitFor, go, data } = t
  const submitForm = `(document.querySelector('button[form=agent-form]').click(), true)`
  const errorsShown = `[...document.querySelectorAll('#agent-form [id$=-error]')].map(e => e.id)`
  const agentOf = (id, field) => `__t.data().agents.find(a => a.id === '${id}')?.${field}`

  await t.resetData()

  await step('Directory', async () => {
    await go('/agents')
    const d = await data()
    const rows = workload(d)
    check('Metric: total agents', (await evaluate(`__t.metric('Total agents')`)) === '6')
    check('Metric: available agents', (await evaluate(`__t.metric('Available')`)) === String(rows.filter((r) => r.available).length), `${rows.filter((r) => r.available).length}`)
    check('Metric: agents at capacity', (await evaluate(`__t.metric('At capacity')`)) === String(rows.filter((r) => r.atCapacity).length))
    const assigned = rows.reduce((s, r) => s + r.active, 0)
    check('Metric: total active tickets assigned', (await evaluate(`__t.metric('Active tickets assigned')`)) === String(assigned), `${assigned}`)
    check('Table lists all agents', (await evaluate('__t.rows()')) === 6)
    const headers = await evaluate(`[...document.querySelectorAll('main thead th')].map(th => th.textContent.trim())`)
    check('Table columns incl. department, availability, active, resolved, workload', ['Agent', 'Department', 'Availability', 'Active', 'Resolved', 'Workload vs capacity'].every((h) => headers.some((x) => x.startsWith(h))))
    check('Workload meters expose role="meter"', (await evaluate(`document.querySelectorAll('main table [role=meter]').length`)) === 6)

    await evaluate(`__t.set('#agent-search', 'grace')`)
    await waitFor(`__t.rows() === 1 && __t.text().includes('Grace Lee')`, 'search by name')
    check('Search by name', true)
    await evaluate(`__t.set('#agent-search', 'AGT-03')`)
    await waitFor(`__t.rows() === 1 && __t.text().includes('Aisha Khan')`, 'search by id')
    check('Search by agent ID', true)
    await evaluate(`__t.click('Clear filters')`)
    await waitFor(`location.search === '' && __t.rows() === 6`, 'clear')

    await evaluate(`__t.set('#filter-department', 'Tier 2 · Technical')`)
    await waitFor(`__t.rows() === ${d.agents.filter((a) => a.team === 'Tier 2 · Technical').length}`, 'department filter')
    check('Filter by department', true)
    await evaluate(`__t.set('#filter-department', 'all')`)
    await evaluate(`__t.set('#filter-availability', 'offline')`)
    await waitFor(`__t.rows() === ${d.agents.filter((a) => a.availability === 'offline').length}`, 'availability filter')
    check('Filter by availability', true)
    await evaluate(`__t.set('#filter-availability', 'all')`)
    await evaluate(`__t.set('#filter-workload', 'available')`)
    await waitFor(`__t.rows() === ${rows.filter((r) => r.available).length}`, 'workload filter')
    check('Filter by workload: available now', true)
    await evaluate(`__t.click('Clear filters')`)
    await waitFor(`location.search === ''`, 'clear again')

    await evaluate(`([...document.querySelectorAll('main thead button')].find(b => b.textContent.includes('Active')).click(), true)`)
    await waitFor(`location.search.includes('sort=active')`, 'sort active')
    const actives = await evaluate(`[...document.querySelectorAll('main table tbody tr td:nth-child(4)')].map(td => Number(td.textContent))`)
    check('Sort by active tickets', actives.every((n, i) => i === 0 || actives[i - 1] >= n) || actives.every((n, i) => i === 0 || actives[i - 1] <= n), actives.join(','))
  })

  let newId
  await step('Create agent', async () => {
    await go('/agents')
    const before = await data()
    await evaluate(`__t.click('Add agent', 'main button')`)
    await waitFor(`!!document.querySelector('#agent-form')`, 'form open')
    await evaluate(`__t.set('#agent-capacity', '')`)
    await evaluate(submitForm)
    await waitFor(`${errorsShown}.length >= 3`, 'required errors')
    const errs = await evaluate(errorsShown)
    check('Create: name, email and capacity validated', ['agent-name-error', 'agent-email-error', 'agent-capacity-error'].every((e) => errs.includes(e)), errs.join(','))

    await evaluate(`__t.set('#agent-name', 'Meera Pillai')`)
    await evaluate(`__t.set('#agent-email', ${JSON.stringify(before.agents[0].email.toUpperCase())})`)
    await evaluate(`__t.set('#agent-capacity', '0')`)
    await evaluate(submitForm)
    await waitFor(`!!document.querySelector('#agent-email-error') && !!document.querySelector('#agent-capacity-error')`, 'dup + capacity')
    check('Create: duplicate agent email rejected', (await evaluate(`document.querySelector('#agent-email-error').textContent`)).length > 0)
    check('Create: capacity below 1 rejected', true)
    await evaluate(`__t.set('#agent-capacity', '51')`)
    await evaluate(submitForm)
    await waitFor(`!!document.querySelector('#agent-capacity-error')`, 'capacity max')
    check('Create: capacity above 50 rejected', true)
    check('Create: nothing saved while invalid', (await data()).agents.length === before.agents.length)

    await evaluate(`__t.set('#agent-email', 'meera.pillai@supportdesk.example')`)
    await evaluate(`__t.set('#agent-department', 'Billing & Accounts')`)
    await evaluate(`__t.set('#agent-availability', 'online')`)
    await evaluate(`__t.set('#agent-capacity', '5')`)
    await evaluate(submitForm)
    await waitFor(`!document.querySelector('#agent-form')`, 'form closes')
    const created = (await data()).agents.find((a) => a.name === 'Meera Pillai')
    newId = created?.id
    check('Create: agent saved with next ID', newId === 'AGT-07', newId)
    check('Create: fields stored', created?.team === 'Billing & Accounts' && created?.capacity === 5 && created?.availability === 'online')
    await waitFor(`__t.metric('Total agents') === '7'`, 'total updates')
    check('Create: directory metrics update', true)

    // Appears immediately in the ticket form's agent list
    await evaluate(`(document.querySelector('header button[aria-label="Create ticket"]').click(), true)`)
    await waitFor(`!!document.querySelector('#ticket-assignee')`, 'ticket form')
    check('New agent available in ticket form immediately', await evaluate(`[...document.querySelectorAll('#ticket-assignee option')].some(o => o.value === '${newId}')`))
    await evaluate(`__t.click('Cancel', '[role=dialog] button')`)
    await waitFor(`!document.querySelector('[role=dialog]')`, 'form closed')
  })

  await step('Profile', async () => {
    await go(`/agents/${newId}`)
    const text = await evaluate('__t.text()')
    check('Profile: name, ID, department, email shown', ['Meera Pillai', newId, 'Billing & Accounts', 'meera.pillai@supportdesk.example'].every((s) => text.includes(s)))
    check('Profile: workload against capacity', (await evaluate(`__t.metric('Active tickets')`)) === '0 / 5')
    check('Profile: no unsupported metrics — empty states instead', text.includes('No resolved tickets yet') && text.includes('No feedback yet'))
    check('Profile: no active tickets empty state', text.includes('has no active tickets'))

    const neha = workload(await data()).find((a) => a.name === 'Neha Sharma')
    await go(`/agents/${neha.id}`)
    check('Seeded profile: active / capacity matches data', (await evaluate(`__t.metric('Active tickets')`)) === `${neha.active} / ${neha.capacity}`)
    check('Seeded profile: assigned tickets listed', (await evaluate(`__t.section('Assigned tickets').querySelectorAll('tbody tr').length`)) === neha.active)
    const csat = await evaluate(`__t.metric('Satisfaction')`)
    check('Seeded profile: CSAT shown where feedback exists', /\d+%/.test(csat) || csat === '—', csat)
  })

  await step('Availability and capacity', async () => {
    await go(`/agents/${newId}`)
    await evaluate(`__t.set('#agent-availability-select', 'away')`)
    await waitFor(`${agentOf(newId, 'availability')} === 'away'`, 'availability saved')
    check('Availability update saves', (await evaluate('__t.toast()')).includes('away'))
    check('Header badge reflects availability', (await evaluate(`document.querySelector('main header, main')?.innerText`)).includes('Away'))

    check('Save capacity disabled until changed', await evaluate(`__t.byText('Save capacity', 'main button').disabled`))
    await evaluate(`__t.set('#agent-capacity-input', '0')`)
    await evaluate(`(__t.byText('Save capacity', 'main button').click(), true)`)
    await waitFor(`!!document.querySelector('#agent-capacity-input-error')`, 'capacity error')
    check('Capacity validation on profile', (await data()).agents.find((a) => a.id === newId).capacity === 5)
    await evaluate(`__t.set('#agent-capacity-input', '3')`)
    await evaluate(`(__t.byText('Save capacity', 'main button').click(), true)`)
    await waitFor(`${agentOf(newId, 'capacity')} === 3`, 'capacity saved')
    await waitFor(`__t.metric('Active tickets') === '0 / 3'`, 'metric updates')
    check('Capacity update saves and updates workload', true)
    await t.reload()
    check('Availability and capacity persist after reload', (await evaluate(`document.querySelector('#agent-availability-select').value`)) === 'away' && (await evaluate(`document.querySelector('#agent-capacity-input').value`)) === '3')
  })

  let moved
  await step('Assign and reassign', async () => {
    await go(`/agents/${newId}`)
    await evaluate(`__t.click('Assign tickets', 'main button')`)
    await waitFor(`__t.dialog().includes('Assign tickets to Meera Pillai')`, 'assign modal')
    await evaluate(`__t.click('All active (reassign)', '[role=dialog] button')`)
    await waitFor(`document.querySelectorAll('[role=dialog] input[type=checkbox]').length > 2`, 'candidates')
    const before = await data()
    await evaluate(`(() => { const boxes = document.querySelectorAll('[role=dialog] input[type=checkbox]'); boxes[0].click(); boxes[1].click(); return true })()`)
    await waitFor(`!!__t.byText('Assign 2 tickets', '[role=dialog] button')`, 'button count')
    await evaluate(`__t.click('Assign 2 tickets', '[role=dialog] button')`)
    await waitFor(`__t.data().tickets.filter(t => t.assigneeId === '${newId}').length === 2`, 'assigned')
    const after = await data()
    moved = after.tickets.filter((x) => x.assigneeId === newId).map((x) => x.id)
    check('Assign: two tickets assigned to the agent', moved.length === 2, moved.join(','))
    check('Assign: only active tickets offered', after.tickets.filter((x) => moved.includes(x.id)).every((x) => ACTIVE.includes(x.status)))
    check('Assign: each change logged on the ticket', moved.every((id) => after.activities.some((a) => a.ticketId === id && a.type === 'ticket_assigned' && a.message.includes('Meera Pillai') && !before.activities.some((b) => b.id === a.id))))
    await waitFor(`__t.metric('Active tickets') === '2 / 3' && __t.section('Assigned tickets').querySelectorAll('tbody tr').length === 2`, 'profile updates')
    check('Assign: profile workload and table update', true)

    await evaluate(`__t.set('#reassign-${moved[0]}', 'AGT-02')`)
    await waitFor(`__t.data().tickets.find(t => t.id === '${moved[0]}').assigneeId === 'AGT-02'`, 'row reassign')
    check('Reassign from profile row', (await evaluate('__t.toast()')).includes('reassigned'))
    await evaluate(`__t.set('#reassign-${moved[1]}', '')`)
    await waitFor(`__t.data().tickets.find(t => t.id === '${moved[1]}').assigneeId === null`, 'row unassign')
    check('Unassign from profile row', true)

    // Put one back so the delete-restriction path has something to move
    await evaluate(`__t.click('Assign tickets', 'main button')`)
    await waitFor(`!!document.querySelector('[role=dialog]')`, 'assign modal 2')
    await waitFor(`document.querySelectorAll('[role=dialog] input[type=checkbox]').length > 0`, 'unassigned candidates')
    await evaluate(`(document.querySelector('[role=dialog] input[type=checkbox]').click(), true)`)
    await evaluate(`__t.click('Assign 1 ticket', '[role=dialog] button')`)
    await waitFor(`__t.data().tickets.filter(t => t.assigneeId === '${newId}').length === 1`, 'assigned unassigned')
    check('Assign from the unassigned queue', true)

    await evaluate(`__t.set('#agent-availability-select', 'online')`)
    await evaluate(`__t.set('#agent-capacity-input', '1')`)
    await evaluate(`(__t.byText('Save capacity', 'main button').click(), true)`)
    await waitFor(`${agentOf(newId, 'capacity')} === 1`, 'capacity 1')
    await go('/agents')
    const rows = workload(await data())
    check('At-capacity count updates on the directory', (await evaluate(`__t.metric('At capacity')`)) === String(rows.filter((r) => r.atCapacity).length) && rows.find((r) => r.id === newId).atCapacity)
  })

  await step('Edit agent', async () => {
    await go(`/agents/${newId}`)
    await evaluate(`__t.click('Edit', 'main button')`)
    await waitFor(`document.querySelector('#agent-name')?.value === 'Meera Pillai'`, 'prefilled')
    await evaluate(`__t.set('#agent-name', 'Meera P. Pillai')`)
    await evaluate(`__t.set('#agent-department', 'Escalations')`)
    await evaluate(submitForm)
    await waitFor(`document.querySelector('main h1').textContent === 'Meera P. Pillai'`, 'edit saved')
    check('Edit: name and department saved', (await data()).agents.find((a) => a.id === newId).team === 'Escalations')
  })

  await step('Delete restrictions', async () => {
    await go(`/agents/${newId}`)
    await evaluate(`__t.click('Delete', 'main button')`)
    await waitFor(`__t.dialog().includes('can’t be deleted yet')`, 'blocked dialog')
    const msg = await evaluate('__t.dialog()')
    check('Delete blocked while tickets reference the agent', msg.includes('1 ticket references'), msg.split('\n')[1])
    check('Blocked dialog offers a reassignment target', await evaluate(`!!document.querySelector('#reassign-target')`))
    const referenced = (await data()).tickets.filter((x) => x.assigneeId === newId).map((x) => x.id)
    await evaluate(`__t.set('#reassign-target', 'AGT-05')`)
    await evaluate(`__t.click('Move 1 ticket', '[role=dialog] button')`)
    await waitFor(`__t.dialog().includes('Delete Meera P. Pillai?')`, 'confirm after move')
    const d = await data()
    check(
      'Reassign-before-delete moves the tickets, then offers delete',
      !d.tickets.some((x) => x.assigneeId === newId) && referenced.every((id) => d.tickets.find((x) => x.id === id).assigneeId === 'AGT-05'),
    )
    await evaluate(`__t.click('Delete agent', '[role=dialog] button')`)
    await waitFor(`location.pathname === '/agents' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'redirect')
    check('Delete removes the agent', !(await data()).agents.some((a) => a.id === newId))
    check('Directory total back to 6', (await evaluate(`__t.metric('Total agents')`)) === '6')

    const seeded = workload(await data()).find((a) => a.name === 'Neha Sharma')
    const refs = (await data()).tickets.filter((x) => x.assigneeId === seeded.id).length
    await go(`/agents/${seeded.id}`)
    await evaluate(`__t.click('Delete', 'main button')`)
    await waitFor(`__t.dialog().includes('can’t be deleted yet')`, 'seeded blocked')
    check('Seeded agent with history cannot be deleted directly', (await evaluate('__t.dialog()')).includes(`${refs} tickets reference`), `${refs} tickets`)
    await evaluate(`__t.click('Cancel', '[role=dialog] button')`)
    check('Cancel leaves the agent untouched', (await data()).agents.some((a) => a.id === seeded.id))
  })
}
