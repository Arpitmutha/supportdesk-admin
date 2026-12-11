# End-to-end tests

Browser tests for the SupportDesk demo. They build the app, serve `dist/` with
`vite preview`, open a headless Chromium-based browser (Chrome, Edge or Chromium)
and drive it through the DevTools protocol. They use only Node built-ins
(`fetch`, `WebSocket`, `child_process`), so there is nothing extra to install.

## Requirements

- Node.js 22 or newer, which has a global `WebSocket`
- Dependencies installed with `npm install`
- Google Chrome, Microsoft Edge or Chromium. The runner looks in the usual install
  locations. To use a different browser, set `BROWSER_PATH`:

  ```sh
  BROWSER_PATH="/path/to/chrome" npm run test:e2e       # macOS / Linux
  $env:BROWSER_PATH="C:\path\to\chrome.exe"; npm run test:e2e   # PowerShell
  ```

## Running

```sh
npm run test:e2e                         # build, then run every spec
npm run test:e2e -- customers agents     # run only some specs
npm run test:e2e -- --no-build           # reuse the existing dist/
npm run test:e2e -- --artifacts e2e-out  # save screenshots to ./e2e-out
npm run screenshots                      # regenerate docs/screenshots (opt-in `docs` spec)
```

Each check prints one `PASS` or `FAIL` line, and a summary follows at the end.
The process exits with code 1 if any check fails. The runner picks free ports
and creates a temporary browser profile, which it deletes afterwards.
Screenshots stay in the temporary folder printed at the end, or in the folder
given to `--artifacts`. Keep that folder out of version control.

Every spec starts by clearing `localStorage`, so it runs against freshly seeded
demo data. `resetData()` then stores a demo session, so specs other than `auth`
open the admin pages directly. `go()` fails if a page unexpectedly redirects to
`/login`, and it waits until the lazily loaded page for the URL is on screen
(`main[data-route]`). The specs only touch the temporary browser profile, never your
normal browser data.

## Specs

| Spec          | Covers                                                                                                                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`        | Frontend-only demo login: page content and disclosure, validation (empty, malformed, wrong or unknown credentials, case-sensitive password), password toggle, all modules and deep links redirect to `/login`, return to the requested page after sign-in, session persistence across reloads, tampered sessions rejected, sign out keeps data, back button after sign-out, dark and mobile login page |
| `tickets`     | Phase 1–2 regression: dashboard links, ticket search, filters, sorting, pagination, CSV export, create/edit validation, assign, status, replies, notes, resolve/reopen, delete, persistence, reset |
| `customers`   | Directory metrics, search (name, email, ID, company), filters, sorting, CSV export, create/edit validation, duplicate emails, profile, tickets from a profile, deletion rules                     |
| `agents`      | Directory metrics and filters, create/edit validation, availability and capacity updates, assigning and reassigning tickets, reassign-then-delete flow, deletion rules                                   |
| `analytics`   | All six KPIs, status/category/priority/CSAT distributions and agent figures recalculated independently; 7/30/90-day, all-time and custom ranges; category and agent filters; tooltips; CSV matches the screen and neutralises formulas; empty periods and an empty dataset |
| `settings`    | Profile validation, save, discard and persistence; light/dark/system themes (OS preference emulated) on pages, charts, dialogs and forms; sidebar preference; notification preferences and the in-app bell; department add/rename/delete rules; JSON backup, restore and five kinds of invalid file; demo reset; migration of older saved data |
| `integration` | Global search to customers and agents, profile links from tickets and the dashboard, new records in ticket forms, dashboard updates, persistence after refresh                                       |
| `responsive`  | No horizontal overflow at 1440×900, 834×1112 (tablet) and 375×812 (device emulation) on every page including Analytics and Settings, mobile layouts, dialog fit, dark-theme pages, plus desktop, mobile and dark screenshots |

## Layout

```
tests/e2e/
  run.mjs            runner: build, preview server, browser, spec loop, cleanup
  lib/processes.mjs  browser discovery, free ports, start/stop process trees
  lib/session.mjs    DevTools client and page helpers (go, evaluate, waitFor, check…)
  lib/download.mjs   CSV download helper
  specs/*.mjs        one default-exported async function per spec
  specs/docs.mjs     opt-in: writes the README screenshots to docs/screenshots (not part of the default run)
```

To add a spec, create `specs/<name>.mjs` that exports `async function (t)`, then
add its name to `SPECS` in `run.mjs`. Code passed to `t.evaluate()` runs inside
the page. There, `__t` provides helpers such as `__t.set(selector, value)`, which
sets a value the way React expects, `__t.click(text, selector)`, `__t.metric(label)`
and `__t.data()`, which returns the stored app data.
