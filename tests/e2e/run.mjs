#!/usr/bin/env node
// SupportDesk end-to-end runner.
//
//   npm run test:e2e                      build, then run every spec
//   npm run test:e2e -- customers agents  run only the named specs
//   npm run test:e2e -- --no-build        reuse the existing dist/
//   npm run test:e2e -- --artifacts out   keep screenshots in ./out
//   npm run screenshots                   regenerate docs/screenshots (opt-in "docs" spec)
//
// Serves dist/ with `vite preview`, drives a headless Chromium-based browser over the
// DevTools protocol and prints one PASS/FAIL line per check. Exit code 1 on any failure.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { findBrowser, freePort, start, stop, waitForHttp } from './lib/processes.mjs'
import { connect } from './lib/session.mjs'

const SPECS = ['auth', 'tickets', 'customers', 'agents', 'integration', 'analytics', 'settings', 'responsive']
// Run only when named: they write files into the repository rather than test behaviour.
const OPTIONAL = ['docs']

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const option = (name) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}
const optionValues = new Set([option('--artifacts')].filter(Boolean))
const requested = args.filter((a) => !a.startsWith('--') && !optionValues.has(a))
const ALL = [...SPECS, ...OPTIONAL]
const unknown = requested.filter((s) => !ALL.includes(s))
if (unknown.length) {
  console.error(`Unknown spec(s): ${unknown.join(', ')}. Available: ${ALL.join(', ')}`)
  process.exit(2)
}
const specs = requested.length ? ALL.filter((s) => requested.includes(s)) : SPECS

if (!flag('--no-build')) {
  console.log('Building…')
  // npm sets npm_execpath when this runs as `npm run test:e2e`; otherwise fall back to a shell command.
  const build = process.env.npm_execpath
    ? spawnSync(process.execPath, [process.env.npm_execpath, 'run', 'build'], { cwd: root, stdio: 'inherit' })
    : spawnSync('npm run build', { cwd: root, stdio: 'inherit', shell: true })
  if (build.status !== 0) process.exit(build.status ?? 1)
} else if (!existsSync(path.join(root, 'dist', 'index.html'))) {
  console.error('dist/ is missing — run without --no-build, or run `npm run build` first.')
  process.exit(2)
}

const scratch = mkdtempSync(path.join(os.tmpdir(), 'supportdesk-e2e-'))
const downloadDir = path.join(scratch, 'downloads')
const profileDir = path.join(scratch, 'profile')
const artifactsDir = option('--artifacts') ? path.resolve(option('--artifacts')) : path.join(scratch, 'screenshots')
for (const dir of [downloadDir, profileDir, artifactsDir]) mkdirSync(dir, { recursive: true })

let server
let browser
let session
const keepAlive = setInterval(() => {}, 1000) // Node's WebSocket does not keep the event loop alive on its own

async function cleanup() {
  clearInterval(keepAlive)
  session?.close()
  await Promise.all([stop(browser), stop(server)])
  // Screenshots are kept for inspection; the browser profile and downloads are not.
  for (const dir of [profileDir, downloadDir]) {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
    } catch (e) {
      console.warn(`Could not remove ${dir} (${e.code}); it is in the system temp folder and safe to delete.`)
    }
  }
}
process.on('SIGINT', async () => {
  await cleanup()
  process.exit(130)
})

let exitCode = 1
try {
  const appPort = await freePort()
  const baseUrl = `http://127.0.0.1:${appPort}`
  server = start(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(appPort), '--strictPort'], { cwd: root })
  await waitForHttp(baseUrl).catch((e) => {
    throw new Error(`${e.message}\n${server.output()}`)
  })

  const debugPort = await freePort()
  const browserPath = findBrowser()
  browser = start(browserPath, [
    '--headless=new',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--window-size=1440,900',
    'about:blank',
  ])
  await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`)
  console.log(`App ${baseUrl} · browser ${path.basename(browserPath)}\n`)

  session = await connect(debugPort, baseUrl, { downloadDir, artifactsDir })
  for (const name of specs) {
    console.log(`▸ ${name}`)
    session.setSuite(name)
    const errorsBefore = session.errors.length
    const { default: run } = await import(`./specs/${name}.mjs`)
    await session.step(`${name}: suite`, () => run(session))
    const newErrors = session.errors.slice(errorsBefore)
    session.check(`${name}: no console errors or uncaught exceptions`, newErrors.length === 0, newErrors.slice(0, 3).join(' | '))
    console.log('')
  }

  const failed = session.results.filter((r) => !r.ok)
  console.log(`${session.results.length - failed.length}/${session.results.length} checks passed`)
  for (const f of failed) console.log(`  ✗ [${f.suite}] ${f.name}${f.detail ? ` — ${f.detail}` : ''}`)
  console.log(`Screenshots: ${artifactsDir}`)
  exitCode = failed.length ? 1 : 0
} catch (e) {
  console.error(e)
} finally {
  await cleanup()
}
process.exit(exitCode)
