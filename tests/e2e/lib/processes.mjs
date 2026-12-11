// Starting and stopping the preview server and the headless browser.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import path from 'node:path'

const isWindows = process.platform === 'win32'

/** Finds a Chromium-based browser: BROWSER_PATH first, then common install locations. */
export function findBrowser() {
  if (process.env.BROWSER_PATH) {
    if (!existsSync(process.env.BROWSER_PATH)) throw new Error(`BROWSER_PATH does not exist: ${process.env.BROWSER_PATH}`)
    return process.env.BROWSER_PATH
  }
  const env = process.env
  const candidates = isWindows
    ? [env['PROGRAMFILES(X86)'], env.PROGRAMFILES, env.LOCALAPPDATA]
        .filter(Boolean)
        .flatMap((root) => [
          path.join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
          path.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        ])
    : process.platform === 'darwin'
      ? [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
          '/Applications/Chromium.app/Contents/MacOS/Chromium',
        ]
      : (env.PATH ?? '')
          .split(path.delimiter)
          .flatMap((dir) => ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].map((b) => path.join(dir, b)))
  const found = candidates.find((c) => existsSync(c))
  if (!found) throw new Error('No Chrome, Edge or Chromium found. Set BROWSER_PATH to a Chromium-based browser executable.')
  return found
}

/** Asks the OS for an unused TCP port. */
export function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer()
    srv.unref()
    srv.on('error', reject)
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address()
      srv.close(() => resolve(port))
    })
  })
}

export function start(command, args, options = {}) {
  const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], detached: !isWindows, ...options })
  let output = ''
  child.stdout.on('data', (d) => (output += d))
  child.stderr.on('data', (d) => (output += d))
  child.output = () => output
  return child
}

/** Stops a child process and everything it started; resolves once it has exited (or after 5 s). */
export function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return Promise.resolve()
  const exited = new Promise((resolve) => {
    child.once('exit', resolve)
    setTimeout(resolve, 5000).unref()
  })
  try {
    if (isWindows) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    else process.kill(-child.pid, 'SIGTERM')
  } catch {
    child.kill()
  }
  return exited
}

export async function waitForHttp(url, timeoutMs = 20000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url)
      if (r.ok) return r
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(`Timed out waiting for ${url}`)
}
