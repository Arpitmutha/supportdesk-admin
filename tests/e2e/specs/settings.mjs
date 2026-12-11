// Phase 4: settings — profile, appearance, notifications, departments, backup/restore, reset.
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { downloadFile } from '../lib/download.mjs'

export default async function settings(t) {
  const { check, step, evaluate, waitFor, go, data, url } = t
  const section = (key) => go(`/settings?section=${key}`)
  const prefs = () => evaluate(`JSON.parse(localStorage.getItem('supportdesk:settings:v1'))`)

  await t.resetData()

  await step('Profile', async () => {
    await go('/')
    await evaluate(`(document.querySelector('button[aria-label="Open profile menu"]').click(), true)`)
    await evaluate(`__t.click('Account settings', '[role=menuitem]')`)
    await waitFor(`location.pathname === '/settings' && !!document.querySelector('#profile-form') && document.querySelector('main')?.dataset.route === location.pathname && !document.querySelector('[data-loading]')`, 'account settings')
    check('Profile menu "Account settings" opens the profile section', (await url()).includes('section=profile'))
    check('Profile is labelled as a local demo profile', (await evaluate('__t.text()')).includes('not an authenticated account'))
    check('Save is disabled until something changes', await evaluate(`__t.byText('Save changes', 'main button').disabled`))

    await evaluate(`__t.set('#profile-name', 'A')`)
    await evaluate(`__t.set('#profile-email', 'not-an-email')`)
    await evaluate(`__t.set('#profile-initials', 'A1')`)
    await evaluate(`(document.querySelector('#profile-form').requestSubmit(), true)`)
    await waitFor(`document.querySelectorAll('#profile-form [id$=-error]').length === 3`, 'profile errors')
    check('Profile validation: name, email and initials', true)
    check('Invalid profile is not saved', (await prefs()).profile.name === 'Demo Admin')

    await evaluate(`__t.set('#profile-name', 'Riya Kapoor')`)
    await evaluate(`__t.set('#profile-email', 'Riya.Kapoor@Example.com ')`)
    await evaluate(`__t.set('#profile-title', 'Head of Support')`)
    await evaluate(`__t.set('#profile-initials', 'rk')`)
    await evaluate(`(document.querySelector('#profile-form').requestSubmit(), true)`)
    await waitFor(`JSON.parse(localStorage.getItem('supportdesk:settings:v1')).profile.name === 'Riya Kapoor'`, 'profile saved')
    const saved = (await prefs()).profile
    check('Profile saved (email normalised, initials upper-cased)', saved.email === 'riya.kapoor@example.com' && saved.initials === 'RK' && saved.jobTitle === 'Head of Support')
    check('Top bar shows the new name and initials', (await evaluate(`document.querySelector('button[aria-label="Open profile menu"]').innerText`)).includes('RK'))

    await evaluate(`__t.set('#profile-name', 'Temporary Name')`)
    await evaluate(`__t.click('Discard changes', 'main button')`)
    await waitFor(`document.querySelector('#profile-name').value === 'Riya Kapoor'`, 'discard')
    check('Discard changes restores the saved values', true)

    await go('/tickets/TKT-1001')
    await evaluate(`__t.set('#prop-priority', 'urgent')`)
    await waitFor(`__t.data().activities.some(a => a.ticketId === 'TKT-1001' && a.type === 'priority_changed' && a.actor === 'Riya Kapoor')`, 'actor')
    check('New activity is attributed to the profile name', true)
    await t.reload()
    check('Profile persists after refresh', (await evaluate(`document.querySelector('button[aria-label="Open profile menu"]').innerText`)).includes('RK'))
  })

  await step('Appearance', async () => {
    await t.colorScheme('light')
    await section('appearance')
    const isDark = () => evaluate(`document.documentElement.classList.contains('dark')`)
    check('System theme follows a light OS setting', !(await isDark()) && (await evaluate(`document.querySelector('[data-testid=resolved-theme]').textContent`)) === 'light')
    await t.colorScheme('dark')
    await waitFor(`document.documentElement.classList.contains('dark')`, 'system dark')
    check('System theme follows a dark OS setting live', true)
    await t.colorScheme('light')
    await waitFor(`!document.documentElement.classList.contains('dark')`, 'system light again')

    await evaluate(`([...document.querySelectorAll('input[name=theme]')].find(i => i.closest('label').innerText.includes('Dark')).click(), true)`)
    await waitFor(`document.documentElement.classList.contains('dark')`, 'dark')
    const bg = await evaluate(`getComputedStyle(document.body).backgroundColor`)
    check('Dark theme darkens the page', bg === 'rgb(15, 20, 29)', bg)
    await t.reload()
    check('Dark theme persists after refresh (applied before first paint)', await isDark())
    await go('/analytics?range=all')
    const series = await evaluate(`getComputedStyle(document.documentElement).getPropertyValue('--color-series-1').trim()`)
    check('Charts switch to the dark-validated palette', series === '#338ced', series)
    const card = await evaluate(`getComputedStyle(document.querySelector('main section')).backgroundColor`)
    check('Cards use the dark surface', card === 'rgb(22, 28, 39)', card)
    await go('/customers')
    await evaluate(`__t.click('Add customer', 'main button')`)
    await waitFor(`!!document.querySelector('[role=dialog]')`, 'dialog')
    const dialog = await evaluate(`({ bg: getComputedStyle(document.querySelector('[role=dialog] .shadow-xl')).backgroundColor, input: getComputedStyle(document.querySelector('#customer-name')).backgroundColor, scheme: getComputedStyle(document.documentElement).colorScheme })`)
    check('Dialogs and form fields are dark too', dialog.bg === 'rgb(22, 28, 39)' && dialog.input === 'rgb(22, 28, 39)' && dialog.scheme === 'dark', JSON.stringify(dialog))
    await t.screenshot('dark-customer-form')
    await evaluate(`__t.click('Cancel', '[role=dialog] button')`)
    await section('appearance')
    await evaluate(`([...document.querySelectorAll('input[name=theme]')].find(i => i.closest('label').innerText.includes('Light')).click(), true)`)
    await waitFor(`!document.documentElement.classList.contains('dark')`, 'light')
    check('Light theme restores the light palette', (await evaluate(`getComputedStyle(document.body).backgroundColor`)) !== 'rgb(15, 20, 29)' && (await evaluate(`getComputedStyle(document.documentElement).colorScheme`)) === 'light')
    await t.colorScheme('')

    await evaluate(`([...document.querySelectorAll('input[name=sidebar]')].find(i => i.closest('label').innerText.includes('Collapsed')).click(), true)`)
    await waitFor(`document.querySelector('aside').getBoundingClientRect().width === 68`, 'collapsed')
    await t.reload()
    check('Sidebar preference applies and persists', (await evaluate(`document.querySelector('aside').getBoundingClientRect().width`)) === 68)
    await evaluate(`([...document.querySelectorAll('input[name=sidebar]')].find(i => i.closest('label').innerText.includes('Expanded')).click(), true)`)
    await waitFor(`document.querySelector('aside').getBoundingClientRect().width === 240`, 'expanded')
  })

  await step('Notifications', async () => {
    const badge = () => evaluate(`document.querySelector('[data-testid=unread-count]')?.textContent ?? '0'`)
    await go('/settings?section=notifications')
    const before = Number(await badge())
    const target = (await data()).tickets.find((x) => x.status === 'open' || x.status === 'in_progress').id
    await go(`/tickets/${target}`)
    const current = (await data()).tickets.find((x) => x.id === target).priority
    await evaluate(`__t.set('#prop-priority', '${current === 'low' ? 'high' : 'low'}')`)
    await waitFor(`Number(document.querySelector('[data-testid=unread-count]')?.textContent ?? 0) === ${before + 1}`, 'badge +1')
    check('Priority change raises an in-app notification', true)
    await evaluate(`(document.querySelector('button[aria-label^=Notifications]').click(), true)`)
    await waitFor(`!!document.querySelector('[role=dialog][aria-label=Notifications]')`, 'panel')
    const panel = await evaluate(`document.querySelector('[role=dialog][aria-label=Notifications]').innerText`)
    check('Notification panel lists the event and says nothing is emailed', panel.includes(target) && panel.includes('no emails or push notifications'))
    await evaluate(`__t.click('Mark all as read', '[role=dialog] button')`)
    await waitFor(`!document.querySelector('[data-testid=unread-count]')`, 'read')
    check('Mark all as read clears the badge', true)
    await evaluate(`(document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })), true)`)

    await section('notifications')
    await evaluate(`(document.querySelector('#notify-priority').click(), true)`)
    await waitFor(`document.querySelector('#notify-priority').getAttribute('aria-checked') === 'false'`, 'toggle off')
    check('Priority notifications can be turned off', (await prefs()).notifications.priority === false)
    await go(`/tickets/${target}`)
    const p2 = (await data()).tickets.find((x) => x.id === target).priority
    await evaluate(`__t.set('#prop-priority', '${p2 === 'medium' ? 'urgent' : 'medium'}')`)
    await t.sleep(300)
    check('Disabled kind raises no notification', !(await evaluate(`!!document.querySelector('[data-testid=unread-count]')`)))
    await evaluate(`__t.set('#prop-status', 'resolved')`)
    await waitFor(`!!document.querySelector('[data-testid=unread-count]')`, 'resolution notification')
    check('Resolution notifications still arrive', true)
    await t.reload()
    check('Notification preferences persist after refresh', (await prefs()).notifications.priority === false && (await prefs()).notifications.resolution === true)
  })

  await step('Departments', async () => {
    await section('departments')
    const depts = () => evaluate(`__t.data().departments`)
    check('Existing departments listed with agent counts', (await evaluate(`document.querySelectorAll('[data-department]').length`)) === (await depts()).length && (await evaluate('__t.text()')).includes('2 agents'))
    await evaluate(`__t.set('#department-new', '  Onboarding   Team ')`)
    await evaluate(`__t.click('Add department', 'main button')`)
    await waitFor(`__t.data().departments.includes('Onboarding Team')`, 'added')
    check('Add department (whitespace tidied)', true)
    await evaluate(`__t.set('#department-new', 'onboarding team')`)
    await evaluate(`__t.click('Add department', 'main button')`)
    await waitFor(`!!document.querySelector('#department-new-error')`, 'dup')
    check('Duplicate department name rejected (case-insensitive)', (await depts()).filter((x) => x.toLowerCase() === 'onboarding team').length === 1)

    await go('/agents')
    check('New department appears in agent filters', await evaluate(`[...document.querySelectorAll('#filter-department option')].some(o => o.value === 'Onboarding Team')`))
    await evaluate(`__t.click('Add agent', 'main button')`)
    await waitFor(`!!document.querySelector('#agent-department')`, 'agent form')
    check('New department appears in the agent form', await evaluate(`[...document.querySelectorAll('#agent-department option')].some(o => o.value === 'Onboarding Team')`))
    await evaluate(`__t.click('Cancel', '[role=dialog] button')`)

    await section('departments')
    await evaluate(`(document.querySelector('button[aria-label="Rename Billing & Accounts"]').click(), true)`)
    await waitFor(`!!document.querySelector('#department-rename')`, 'rename input')
    await evaluate(`__t.set('#department-rename', 'Billing Support')`)
    await evaluate(`(document.querySelector('#department-rename').form.requestSubmit(), true)`)
    await waitFor(`__t.data().departments.includes('Billing Support')`, 'renamed')
    const d = await data()
    check('Rename updates the department and its agents', !d.departments.includes('Billing & Accounts') && d.agents.find((a) => a.name === 'Aisha Khan').team === 'Billing Support')
    await go('/agents/AGT-03')
    check('Renamed department shows on agent profile', (await evaluate('__t.text()')).includes('Billing Support'))

    await section('departments')
    await evaluate(`(document.querySelector('button[aria-label="Delete Billing Support"]').click(), true)`)
    await waitFor(`__t.dialog().includes('can’t be deleted')`, 'blocked')
    check('Deleting a department in use is blocked with an explanation', (await evaluate('__t.dialog()')).includes('1 agent belongs'))
    await evaluate(`__t.click('Close', '[role=dialog] button')`)
    check('Department in use is kept', (await depts()).includes('Billing Support'))
    await evaluate(`(document.querySelector('button[aria-label="Delete Onboarding Team"]').click(), true)`)
    await waitFor(`__t.dialog().includes('Delete “Onboarding Team”?')`, 'confirm')
    await evaluate(`__t.click('Delete department', '[role=dialog] button')`)
    await waitFor(`!__t.data().departments.includes('Onboarding Team')`, 'deleted')
    check('Unused department can be deleted after confirmation', true)
    await t.reload()
    check('Department changes persist after refresh', (await depts()).includes('Billing Support') && !(await depts()).includes('Onboarding Team'))
  })

  await step('Backup and restore', async () => {
    await section('data')
    check('Storage limitations are explained', (await evaluate('__t.text()')).includes('only in this browser profile'))
    const before = await data()
    const file = await downloadFile(t, 'Export JSON backup', '.json')
    check('JSON backup downloads', !!file, file?.name)
    const backup = JSON.parse(file.text)
    check(
      'Backup contains all data and preferences',
      backup.app === 'SupportDesk' && backup.format === 1 && backup.version === '1.0.0' && backup.data.tickets.length === before.tickets.length && backup.data.departments.includes('Billing Support') && backup.settings.profile.name === 'Riya Kapoor',
    )

    // Change things after the backup, then restore it
    await go('/customers')
    await evaluate(`__t.click('Add customer', 'main button')`)
    await waitFor(`!!document.querySelector('#customer-form')`, 'form')
    await evaluate(`__t.set('#customer-name', 'After Backup')`)
    await evaluate(`__t.set('#customer-email', 'after@backup.example')`)
    await evaluate(`__t.set('#customer-company', 'Later Ltd')`)
    await evaluate(`(document.querySelector('button[form=customer-form]').click(), true)`)
    await waitFor(`__t.data().customers.some(c => c.email === 'after@backup.example')`, 'customer added')

    const invalid = [
      ['malformed', '{ "app": "SupportDesk", ', 'not valid JSON'],
      ['wrong-app', JSON.stringify({ hello: 'world' }), 'not a SupportDesk backup'],
      ['bad-reference', JSON.stringify({ ...backup, data: { ...backup.data, tickets: backup.data.tickets.map((x, i) => (i === 0 ? { ...x, customerId: 'CUS-999' } : x)) } }), 'CUS-999'],
      ['bad-department', JSON.stringify({ ...backup, data: { ...backup.data, departments: backup.data.departments.filter((x) => x !== 'Escalations') } }), 'not in the department list'],
      ['bad-status', JSON.stringify({ ...backup, data: { ...backup.data, tickets: backup.data.tickets.map((x, i) => (i === 1 ? { ...x, status: 'done' } : x)) } }), 'unknown status'],
    ]
    await section('data')
    const countBefore = (await data()).customers.length
    for (const [name, content, message] of invalid) {
      const p = path.join(t.downloadDir, `${name}.backup`)
      writeFileSync(p, content)
      await t.setFile('#backup-file', p)
      await waitFor(`(document.querySelector('#backup-errors')?.innerText ?? '').includes(${JSON.stringify(message)})`, `reject ${name}`)
      check(`Invalid backup rejected: ${name}`, (await data()).customers.length === countBefore && !(await evaluate(`!!document.querySelector('[role=dialog]')`)))
    }

    await t.setFile('#backup-file', file.path)
    await waitFor(`__t.dialog().includes('Replace current data with this backup?')`, 'import confirm')
    check('Valid backup shows a summary before replacing', (await evaluate(`document.querySelector('[data-testid=import-summary]').innerText`)).includes(String(before.customers.length)))
    await evaluate(`__t.click('Cancel', '[role=dialog] button')`)
    check('Cancelling the import changes nothing', (await data()).customers.some((c) => c.email === 'after@backup.example'))
    await t.setFile('#backup-file', file.path)
    await waitFor(`!!document.querySelector('[role=dialog]')`, 'import confirm again')
    await evaluate(`__t.click('Replace current data', '[role=dialog] button')`)
    await waitFor(`!__t.data().customers.some(c => c.email === 'after@backup.example')`, 'restored')
    const restored = await data()
    check('Restore replaces data with the backup', JSON.stringify(restored) === JSON.stringify(backup.data))
    await t.reload()
    check('Restored data persists after refresh', (await data()).customers.length === backup.data.customers.length)
  })

  await step('Reset demo data', async () => {
    await section('data')
    await evaluate(`__t.click('Reset demo data', 'main button')`)
    await waitFor(`__t.dialog().includes('Reset demo data?')`, 'reset confirm')
    await evaluate(`__t.click('Cancel', '[role=dialog] button')`)
    check('Reset asks for confirmation (cancel keeps data)', (await data()).departments.includes('Billing Support'))
    await evaluate(`__t.click('Reset demo data', 'main button')`)
    await waitFor(`!!document.querySelector('[role=dialog]')`, 'reset again')
    await evaluate(`__t.click('Reset data', '[role=dialog] button')`)
    await waitFor(`__t.data().departments.includes('Billing & Accounts')`, 'reset done')
    const d = await data()
    check('Reset restores the sample data', d.tickets.length === 30 && d.departments.length === 4 && d.customers.length === 15)
    check('Reset keeps the local profile and preferences', (await prefs()).profile.name === 'Riya Kapoor')
  })

  await step('About', async () => {
    await section('about')
    const text = await evaluate('__t.text()')
    check('About shows name, version 1.0.0, stack and limitations', text.includes('SupportDesk') && (await evaluate(`document.querySelector('[data-testid=app-version]').textContent`)) === '1.0.0' && text.includes('React 19') && text.includes('Current limitations'))
  })

  await step('Compatibility with older saved data', async () => {
    // Phase 3 data had no departments and no settings key — it must load and migrate.
    await evaluate(`(() => { const d = __t.data(); delete d.departments; d.agents[0].team = 'Legacy Team'; localStorage.setItem('supportdesk:data:v1', JSON.stringify(d)); localStorage.removeItem('supportdesk:settings:v1'); localStorage.setItem('supportdesk:pref:sidebarCollapsed', 'true'); return true })()`)
    await go('/settings?section=departments')
    const d = await data()
    check('Departments migrated from older data (legacy team kept)', d.departments.includes('Legacy Team') && d.departments.includes('Escalations'))
    check('Legacy sidebar preference migrated', (await evaluate(`document.querySelector('aside').getBoundingClientRect().width`)) === 68)
  })
}
