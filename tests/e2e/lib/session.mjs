// A thin DevTools-protocol client plus page helpers shared by every spec.
// Uses Node's built-in WebSocket and fetch — no test framework dependency.
import { writeFileSync } from 'node:fs'
import path from 'node:path'

export const STORAGE_KEY = 'supportdesk:data:v1'
export const SESSION_KEY = 'supportdesk:session:v1'
export const DEMO = { email: 'admin@supportdesk.demo', password: 'SupportDesk@123' }
export const DESKTOP = { width: 1440, height: 900 }
export const MOBILE = { width: 375, height: 812 }

// Injected into every evaluation. Sets values the way React expects (native setter + input/change event).
const HELPERS = `
  window.__t = {
    visible: (el) => !!el && el.offsetParent !== null,
    byText(text, sel = 'button, a, [role=tab], [role=menuitem]') {
      return [...document.querySelectorAll(sel)].find((el) => this.visible(el) && el.textContent.replace(/\\s+/g, ' ').trim().includes(text))
    },
    click(text, sel) { const el = this.byText(text, sel); if (!el) throw new Error('no element with text: ' + text); el.click(); return true },
    set(selector, value) {
      const el = document.querySelector(selector)
      if (!el) throw new Error('no element ' + selector)
      const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value)
      el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
      return true
    },
    data() { return JSON.parse(localStorage.getItem('${STORAGE_KEY}')) },
    text() { return document.querySelector('main').innerText },
    dialog() { return document.querySelector('[role=dialog]')?.innerText ?? '' },
    toast() { return document.querySelector('[role=status]:not([data-loading])')?.innerText ?? '' },
    metric(label) {
      const dt = [...document.querySelectorAll('main dl dt')].find((d) => d.textContent.trim() === label)
      return dt?.nextElementSibling?.textContent.trim()
    },
    rows() { return [...document.querySelectorAll('main table tbody tr')].filter((r) => this.visible(r)).length },
    section(title) { return [...document.querySelectorAll('main section')].find((s) => s.querySelector('h2')?.textContent.trim() === title) },
  }
`

export async function connect(debugPort, baseUrl, { downloadDir, artifactsDir }) {
  const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()
  const page = targets.find((t) => t.type === 'page')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })

  let seq = 0
  const pending = new Map()
  const errors = []
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg)
      pending.delete(msg.id)
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text)
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '))
    }
  })

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq
      pending.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)))
      ws.send(JSON.stringify({ id, method, params }))
    })
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

  async function evaluate(expression) {
    const r = await send('Runtime.evaluate', { expression: `(() => { ${HELPERS}; return (${expression}) })()`, returnByValue: true, awaitPromise: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }

  async function waitFor(expression, label, timeout = 5000) {
    const start = Date.now()
    let last
    while (Date.now() - start < timeout) {
      try {
        last = await evaluate(expression)
        if (last) return last
      } catch (e) {
        last = e.message
      }
      await sleep(100)
    }
    throw new Error(`waitFor timed out: ${label} (last: ${JSON.stringify(last)})`)
  }

  const results = []
  let suite = ''
  const check = (name, cond, detail = '') => {
    results.push({ suite, name, ok: !!cond, detail })
    console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`)
  }

  const t = {
    baseUrl,
    downloadDir,
    artifactsDir,
    results,
    errors,
    send,
    sleep,
    evaluate,
    waitFor,
    check,
    setSuite: (name) => (suite = name),
    /** Runs a block; an unexpected exception becomes one failed check instead of aborting the suite. */
    async step(name, fn) {
      try {
        await fn()
      } catch (e) {
        check(name, false, e.message)
      }
    },
    /** Navigates and waits for the page heading. Being bounced to /login unexpectedly is an error. */
    async go(pathname) {
      await send('Page.navigate', { url: baseUrl + pathname })
      await waitFor(`document.readyState === 'complete' && !!document.querySelector('main h1') && (location.pathname === '/login' || document.querySelector('main')?.dataset.route === location.pathname) && !document.querySelector('[data-loading]')`, `load ${pathname}`)
      await sleep(150)
      if (!pathname.startsWith('/login') && (await evaluate('location.pathname')) === '/login') throw new Error(`redirected to /login opening ${pathname}`)
    },
    /** Opens a page whether or not it is the login screen (no redirect check). */
    async open(pathname) {
      await send('Page.navigate', { url: baseUrl + pathname })
      await waitFor(`document.readyState === 'complete' && !!document.querySelector('main h1') && (location.pathname === '/login' || document.querySelector('main')?.dataset.route === location.pathname) && !document.querySelector('[data-loading]')`, `load ${pathname}`)
      await sleep(150)
    },
    /** Stores a demo session directly, as the login form would. Specs other than auth use this. */
    signIn: () => evaluate(`(localStorage.setItem('${SESSION_KEY}', JSON.stringify({ email: '${DEMO.email}', signedInAt: new Date().toISOString() })), true)`),
    signOut: () => evaluate(`(localStorage.removeItem('${SESSION_KEY}'), true)`),
    async reload() {
      await send('Page.reload')
      await waitFor(`document.readyState === 'complete' && !!document.querySelector('main h1') && (location.pathname === '/login' || document.querySelector('main')?.dataset.route === location.pathname) && !document.querySelector('[data-loading]')`, 'reload')
      await sleep(150)
    },
    /** Clears localStorage so the app re-seeds the sample data, then restores a demo session. */
    async resetData() {
      await t.open('/login')
      await evaluate('(localStorage.clear(), true)')
      await t.signIn()
      await t.go('/')
    },
    url: () => evaluate('location.pathname + location.search'),
    data: () => evaluate('__t.data()'),
    async viewport({ width, height }, mobile = false) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })
      await sleep(200)
    },
    async screenshot(name) {
      const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
      const file = path.join(artifactsDir, `${name}.png`)
      writeFileSync(file, Buffer.from(data, 'base64'))
      return file
    },
    /** Puts a file from disk into an <input type=file>, as if the user had picked it. */
    async setFile(selector, filePath) {
      const { root } = await send('DOM.getDocument', { depth: 0 })
      const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector })
      if (!nodeId) throw new Error('no element ' + selector)
      await send('DOM.setFileInputFiles', { nodeId, files: [filePath] })
    },
    /** Emulates the OS colour-scheme preference ("dark", "light" or "" to clear). */
    colorScheme: (value) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] }),
    close: () => ws.close(),
  }

  await send('Runtime.enable')
  await send('Page.enable')
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir }).catch(() =>
    send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir }),
  )
  await t.viewport(DESKTOP)
  return t
}
