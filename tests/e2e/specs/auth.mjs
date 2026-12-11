// Frontend-only demo authentication: login page, validation, protected routes,
// session persistence and logout. Support data must survive sign-in/out.
import { DEMO, DESKTOP, MOBILE, SESSION_KEY, STORAGE_KEY } from '../lib/session.mjs'

const MODULE_ROUTES = ['/', '/tickets', '/customers', '/agents', '/analytics', '/settings']
const SUBMIT = `document.querySelector('form[aria-label="Sign in"] button[type=submit]')`

export default async function auth(t) {
  const { check, step, evaluate, waitFor, open, go } = t
  const session = () => evaluate(`JSON.parse(localStorage.getItem('${SESSION_KEY}'))`)
  const path = () => evaluate('location.pathname')
  const onLogin = () => waitFor(`location.pathname === '/login' && !!document.querySelector('#login-email')`, 'login page')
  const fill = (email, password) => evaluate(`(__t.set('#login-email', ${JSON.stringify(email)}), __t.set('#login-password', ${JSON.stringify(password)}), true)`)
  const submit = () => evaluate(`(${SUBMIT}.click(), true)`)

  // Seed the sample data, then sign out so the visitor starts unauthenticated.
  await t.resetData()
  const ticketId = (await t.data()).tickets[0].id
  await t.signOut()

  await step('Login page', async () => {
    await open('/login')
    await onLogin()
    const text = await evaluate('document.body.innerText')
    check('Login page shows heading and fields', text.includes('Sign in to SupportDesk') && (await evaluate(`!!document.querySelector('#login-email[type=email]') && !!document.querySelector('#login-password[type=password]')`)))
    check('Demo credentials are visible', text.includes(DEMO.email) && text.includes(DEMO.password))
    const notice = await evaluate(`document.querySelector('[data-testid=auth-notice]')?.innerText ?? ''`)
    check('Identified as frontend-only demo authentication', /frontend-only demo authentication/i.test(notice) && /not real security/i.test(notice) && /no server-side/i.test(notice), notice)
    check('No registration / forgot-password / OTP controls', !/(sign up|register|create account|forgot|reset password|one-time|otp|verify email)/i.test(await evaluate(`[...document.querySelectorAll('a, button')].map((b) => b.textContent).join(' | ')`)))
    check('No app navigation while signed out', !(await evaluate(`!!document.querySelector('nav[aria-label="Main navigation"]')`)))
    check('Page title names the login screen', (await evaluate('document.title')).startsWith('Sign in'))
  })

  await step('Protected routes redirect to login', async () => {
    const bounced = []
    for (const route of [...MODULE_ROUTES, `/tickets/${ticketId}`, '/agents/AGT-01', '/no-such-page']) {
      await open(route)
      await onLogin()
      if ((await path()) === '/login') bounced.push(route)
    }
    check('All six modules, detail pages and unknown URLs require a session', bounced.length === MODULE_ROUTES.length + 3, bounced.join(' '))
  })

  await step('Validation', async () => {
    await open('/login')
    await submit()
    await waitFor(`!!document.querySelector('#login-email-error')`, 'email error')
    check('Empty form: email and password required', (await evaluate(`document.querySelector('#login-email-error').textContent + '|' + document.querySelector('#login-password-error')?.textContent`)) === 'Enter your email address.|Enter your password.')
    check('Invalid fields are marked aria-invalid', await evaluate(`document.querySelector('#login-email').getAttribute('aria-invalid') === 'true' && document.querySelector('#login-password').getAttribute('aria-invalid') === 'true'`))
    check('Focus moves to the first invalid field', await evaluate(`document.activeElement?.id === 'login-email'`))

    await fill('admin@supportdesk', 'x')
    await submit()
    await waitFor(`document.querySelector('#login-email-error')?.textContent.includes('valid email')`, 'format error')
    check('Malformed email rejected', !(await evaluate(`!!document.querySelector('#login-password-error')`)))

    await fill(DEMO.email, 'wrong-password')
    await submit()
    await waitFor(`!!document.querySelector('#login-error')`, 'credentials error')
    check('Wrong password: invalid credentials message', /incorrect email or password/i.test(await evaluate(`document.querySelector('#login-error').textContent`)) && (await evaluate(`document.querySelector('#login-error').getAttribute('role')`)) === 'alert')
    check('Wrong password: stays on login with no session', (await path()) === '/login' && (await session()) === null)
    check('Wrong password: password cleared', (await evaluate(`document.querySelector('#login-password').value`)) === '')

    await fill('someone@example.com', DEMO.password)
    await submit()
    await waitFor(`!!document.querySelector('#login-error')`, 'unknown email error')
    check('Unknown email rejected', (await session()) === null)
    check('Password is case-sensitive', await (async () => {
      await fill(DEMO.email, DEMO.password.toLowerCase())
      await submit()
      await t.sleep(200)
      return (await session()) === null && (await path()) === '/login'
    })())
  })

  await step('Password visibility toggle', async () => {
    await fill('', 'secret')
    const btn = `document.querySelector('button[aria-controls=login-password]')`
    check('Toggle starts hidden', (await evaluate(`document.querySelector('#login-password').type`)) === 'password' && (await evaluate(`${btn}.getAttribute('aria-label')`)) === 'Show password')
    await evaluate(`(${btn}.click(), true)`)
    await waitFor(`document.querySelector('#login-password').type === 'text'`, 'shown')
    check('Toggle reveals password', (await evaluate(`${btn}.getAttribute('aria-pressed')`)) === 'true' && (await evaluate(`${btn}.getAttribute('aria-label')`)) === 'Hide password')
    await evaluate(`(${btn}.click(), true)`)
    await waitFor(`document.querySelector('#login-password').type === 'password'`, 'hidden again')
    check('Toggle hides password again', true)
  })

  await step('Sign in returns to the requested page', async () => {
    await open('/tickets?q=billing')
    await onLogin()
    await evaluate(`__t.click('Fill in demo credentials')`)
    await waitFor(`document.querySelector('#login-email').value === '${DEMO.email}' && document.querySelector('#login-password').value === '${DEMO.password}'`, 'filled')
    check('“Fill in demo credentials” fills both fields', true)
    await fill(`  ${DEMO.email.toUpperCase()} `, DEMO.password)
    await submit()
    await waitFor(`location.pathname === '/tickets' && !!document.querySelector('main h1') && document.querySelector('main')?.dataset.route === location.pathname && !document.querySelector('[data-loading]')`, 'deep link after login')
    check('Email match ignores case and surrounding spaces', true)
    check('Deep link (path and query) restored after sign-in', (await t.url()) === '/tickets?q=billing', await t.url())
    const s = await session()
    check('Session stored for the demo account', s?.email === DEMO.email && !Number.isNaN(Date.parse(s?.signedInAt)), JSON.stringify(s))
    check('Password is never stored', !(await evaluate(`Object.keys(localStorage).some((k) => localStorage.getItem(k).includes('${DEMO.password}'))`)))
  })

  await step('Session persists across reloads and direct navigation', async () => {
    await go(`/tickets/${ticketId}`)
    await t.reload()
    check('Reload of a nested route keeps the session', (await path()) === `/tickets/${ticketId}`)
    for (const route of MODULE_ROUTES) await go(route)
    check('All six modules open with a session', true)
    await open('/login')
    await waitFor(`location.pathname === '/' && document.querySelector('main')?.dataset.route === location.pathname && !!document.querySelector('main h1') && !document.querySelector('[data-loading]')`, 'redirect away from login')
    check('Visiting /login while signed in opens Overview', true)
    check('Profile menu says the session is frontend-only', await (async () => {
      await evaluate(`(document.querySelector('[aria-label="Open profile menu"]').click(), true)`)
      await waitFor(`!!document.querySelector('[role=menu]')`, 'menu')
      return /frontend-only/i.test(await evaluate(`document.querySelector('[role=menu]').innerText`))
    })())
    await evaluate(`(document.querySelector('[aria-label="Open profile menu"]').click(), true)`)
  })

  await step('Tampered or malformed session is ignored', async () => {
    await evaluate(`(localStorage.setItem('${SESSION_KEY}', JSON.stringify({ email: 'intruder@example.com', signedInAt: new Date().toISOString() })), true)`)
    await open('/tickets')
    await onLogin()
    check('Session for another email is rejected', true)
    await evaluate(`(localStorage.setItem('${SESSION_KEY}', '{not json'), true)`)
    await open('/')
    await onLogin()
    check('Malformed session is rejected', true)
  })

  await step('Logout keeps data and returns to login', async () => {
    await evaluate(`__t.click('Sign in as demo admin')`)
    await waitFor(`location.pathname === '/' && !!document.querySelector('main h1') && document.querySelector('main')?.dataset.route === location.pathname && !document.querySelector('[data-loading]')`, 'demo login')
    check('“Sign in as demo admin” signs in to Overview', (await session())?.email === DEMO.email)

    // Make a change so we can prove data survives logout.
    await evaluate(`(() => { const d = __t.data(); d.customers[0].company = 'Logout Check Ltd'; localStorage.setItem('${STORAGE_KEY}', JSON.stringify(d)); return true })()`)
    await t.reload()
    const before = await evaluate(`localStorage.getItem('${STORAGE_KEY}')`)
    const prefsBefore = await evaluate(`localStorage.getItem('supportdesk:settings:v1')`)

    await evaluate(`(document.querySelector('[aria-label="Open profile menu"]').click(), true)`)
    await waitFor(`!!__t.byText('Sign out', '[role=menuitem]')`, 'sign out item')
    await evaluate(`__t.click('Sign out', '[role=menuitem]')`)
    await onLogin()
    check('Sign out redirects to login', true)
    check('Sign out removes the session', (await session()) === null)
    check('Sign out keeps support data and preferences', (await evaluate(`localStorage.getItem('${STORAGE_KEY}')`)) === before && (await evaluate(`localStorage.getItem('supportdesk:settings:v1')`)) === prefsBefore)

    await t.send('Page.navigate', { url: t.baseUrl + '/settings' })
    await onLogin()
    check('Protected page after sign-out redirects to login', true)
    await t.send('Runtime.evaluate', { expression: 'history.back()' })
    await t.sleep(300)
    check('Back button does not reopen the console', (await path()) === '/login')

    await fill(DEMO.email, DEMO.password)
    await submit()
    await waitFor(`location.pathname !== '/login' && !!document.querySelector('main h1')`, 'login again')
    check('Data is intact after signing in again', (await t.data()).customers[0].company === 'Logout Check Ltd')
  })

  await step('Login page: dark theme and mobile', async () => {
    await t.signOut()
    await evaluate(`(localStorage.setItem('supportdesk:settings:v1', JSON.stringify({ theme: 'dark' })), true)`)
    await open('/login')
    const dark = await evaluate(`document.documentElement.classList.contains('dark') && getComputedStyle(document.querySelector('main .rounded-2xl')).backgroundColor`)
    check('Login page follows dark theme', !!dark && dark !== 'rgb(255, 255, 255)', String(dark))
    await t.screenshot('login-dark')
    await evaluate(`(localStorage.removeItem('supportdesk:settings:v1'), true)`)

    await t.viewport(MOBILE, true)
    await open('/login')
    check('Mobile: no horizontal overflow', await evaluate('document.documentElement.scrollWidth <= window.innerWidth'))
    check('Mobile: brand panel hidden, compact brand shown', await evaluate(`!__t.visible(document.querySelector('aside')) && __t.visible(document.querySelector('main .lg\\\\:hidden'))`))
    await t.screenshot('login-mobile')
    await t.viewport(DESKTOP)
    await open('/login')
    check('Desktop: brand panel shown', await evaluate(`__t.visible(document.querySelector('aside'))`))
    await t.screenshot('login-desktop')
    check('Login: disclosure is muted text, not a warning box', await evaluate(`!document.querySelector('main [class*="bg-amber"], main [class*="border-amber"]')`))
    for (const vp of [{ width: 1440, height: 900 }, { width: 1366, height: 768 }]) {
      await t.viewport(vp)
      await open('/login')
      const extra = await evaluate('document.documentElement.scrollHeight - window.innerHeight')
      check(`Login fits ${vp.width}×${vp.height} without vertical scrolling`, extra <= 0, `${extra}px`)
    }
    await t.viewport(DESKTOP)
  })

  // Leave a signed-in session for the specs that follow.
  await t.signIn()
}
