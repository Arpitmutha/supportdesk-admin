# SupportDesk – Customer Support and Ticket Management System

SupportDesk is an **admin-side frontend prototype** of a customer support console. A support administrator can log, assign, prioritise and resolve tickets, manage customers, support agents and departments, and review operational analytics.

It was built as an internship portfolio project with **AI assistance**. It runs entirely in the browser: there is no backend, and all data is fictional sample data **persisted in the browser's `localStorage`**. It is a demonstration, not a production system.

![Overview dashboard](docs/screenshots/overview.webp)

> **Demo sign-in:** `admin@supportdesk.demo` / `SupportDesk@123`
> This is **frontend-only demo authentication**. The credentials ship in the JavaScript bundle and are checked in the browser. It provides no real security, no server-side authentication and no authorization. See [Authentication](#authentication-frontend-only-demo).

---

## Contents

- [Problem](#problem)
- [Solution](#solution)
- [Features](#features)
- [Screenshots](#screenshots)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Folder structure](#folder-structure)
- [Business workflow](#business-workflow)
- [Data model](#data-model)
- [Authentication (frontend-only demo)](#authentication-frontend-only-demo)
- [Getting started](#getting-started)
- [Testing](#testing)
- [Deployment (Vercel)](#deployment-vercel)
- [Limitations](#limitations)
- [Future improvements](#future-improvements)
- [License](#license)

## Problem

Small support teams often track customer requests in shared inboxes or spreadsheets. In that setup it is hard to see who owns a request, which tickets are urgent or ageing, whether an agent is overloaded, and how quickly issues are resolved.

## Solution

SupportDesk models the admin side of a help desk in one workspace:

- every request becomes a **ticket** with a status, priority, category, channel, customer and assigned agent
- every change is recorded in an **activity timeline**
- **customers**, **agents** and **departments** are managed alongside tickets, and the relationships between them are enforced (for example, a customer with tickets cannot be deleted)
- **dashboards and analytics** are calculated live from the same data

The goal of this prototype is to show the workflow, data relationships and interface. It does not show infrastructure.

## Features

| Module | What you can do |
| --- | --- |
| **Login** | Frontend-only demo sign-in with validation, invalid-credentials message, password visibility toggle, visible demo credentials and one-click demo sign-in. All admin routes are protected; the session survives a page refresh; sign out from the profile menu. |
| **Overview** | Ticket KPIs with period comparison, ticket-volume chart (14 days / 8 weeks), status distribution, recent tickets, agent workload and recent activity. |
| **Tickets** | Search, status tabs, filters (priority, category, agent), sortable columns, pagination, CSV export, create/edit/delete with validation. The detail page has a conversation history, replies and internal notes (saved locally, never sent), property changes and an activity timeline. Filters live in the URL, so views can be bookmarked. |
| **Customers** | Directory with search, plan filter and sorting; profiles with contact details, ticket history, resolution and satisfaction figures; create, edit and guarded delete. |
| **Support Agents** | Directory with availability, department and workload meters; profiles with capacity settings, assigned tickets, bulk assignment and reassignment; guarded delete that offers to reassign tickets first. |
| **Analytics** | Date ranges (7/30/90 days, all time, custom), category and agent filters, six KPIs with explanations, created-vs-resolved trend, status/category/priority/satisfaction breakdowns, agent performance, backlog ageing and workload distribution. CSV export is protected against spreadsheet formula injection. |
| **Settings** | Admin profile, light/dark/system theme, sidebar preference, in-app notification preferences, department management, JSON backup export and validated import, demo-data reset, storage usage and an About page. |

Across the app:

- global search (Ctrl K)
- in-app notifications (no email or push)
- responsive layouts for desktop, tablet and mobile
- dark mode
- keyboard-accessible dialogs and menus
- confirmation dialogs for destructive actions
- empty and loading states

## Screenshots

All screenshots use the default sample data and the default "Demo Admin" profile. Regenerate them with `npm run screenshots`.

| | |
| --- | --- |
| ![Login page](docs/screenshots/login.webp) **Login** | ![Overview](docs/screenshots/overview.webp) **Overview** |
| ![Ticket management](docs/screenshots/tickets.webp) **Ticket management** | ![Ticket details](docs/screenshots/ticket-details.webp) **Ticket details** |
| ![Customers](docs/screenshots/customers.webp) **Customers** | ![Support agents](docs/screenshots/agents.webp) **Support agents** |
| ![Analytics](docs/screenshots/analytics.webp) **Analytics** | ![Settings](docs/screenshots/settings.webp) **Settings** |
| ![Overview in dark mode](docs/screenshots/overview-dark.webp) **Dark mode – Overview** | ![Analytics in dark mode](docs/screenshots/analytics-dark.webp) **Dark mode – Analytics** |

| Tablet | Mobile | Mobile |
| --- | --- | --- |
| ![Tickets on tablet](docs/screenshots/tablet-tickets.webp) | ![Overview on mobile](docs/screenshots/mobile-overview.webp) | ![Ticket details on mobile](docs/screenshots/mobile-ticket-details.webp) |

## Technology stack

| Area | Choice |
| --- | --- |
| UI | React 19, TypeScript |
| Build | Vite 8 |
| Styling | Tailwind CSS 4 (CSS-variable theme tokens for light and dark) |
| Routing | React Router 7 (route-level code splitting with `React.lazy`) |
| Charts | Recharts 3 (loaded only on pages with charts) |
| Icons | Lucide |
| State | React Context + `useReducer` |
| Persistence | Browser `localStorage` |
| Tests | Dependency-free end-to-end suite: Node + headless Chrome/Edge over the DevTools protocol |
| Linting | ESLint 10 with typescript-eslint and React Hooks rules |

## Architecture

```mermaid
flowchart TD
  Browser[Browser] --> Router[React Router]
  Router -->|/login| Login[LoginPage]
  Router -->|all other routes| Guard{RequireAuth}
  Guard -->|no demo session| Login
  Guard -->|session| Layout[AppLayout: sidebar, top bar, search, notifications]
  Layout --> Pages[Lazy-loaded pages: Overview, Tickets, Customers, Agents, Analytics, Settings]
  Pages --> Store[AppStoreProvider: useReducer]
  Pages --> Prefs[PreferencesProvider]
  Login --> Auth[AuthProvider]
  Store <--> LS1[(localStorage: supportdesk:data:v1)]
  Prefs <--> LS2[(localStorage: supportdesk:settings:v1)]
  Auth <--> LS3[(localStorage: supportdesk:session:v1)]
```

- **Three independent stores:**
  - Support data (tickets, customers, agents, messages, activity, departments)
  - Preferences (profile, theme, sidebar, notifications)
  - The demo session

  Signing out removes only the session.
- **The reducer is the single place where business rules live:**
  - Status changes set or clear `resolvedAt`.
  - Reopening clears a rating.
  - Department renames cascade to agents.
  - Deleting a ticket keeps one audit entry.
  - Every change appends activity records.
- **Saved data is normalized on load.** Older saved data is migrated, and invalid records are dropped instead of crashing the app.
- **Calculations are pure functions** in `src/lib` (`metrics.ts`, `analytics.ts`, `tickets.ts`, …). Pages only render their results.
- **Performance:**
  - Each route is a separate chunk, loaded on first visit.
  - Recharts loads only with the Overview or Analytics charts.

## Folder structure

```
supportdesk-admin/
├── docs/screenshots/        README screenshots (generated by `npm run screenshots`)
├── public/                  Static files (favicon)
├── src/
│   ├── components/
│   │   ├── activity/        Activity timeline
│   │   ├── agents/          Agent forms, assignment and delete dialogs
│   │   ├── analytics/       Trend chart and bar lists
│   │   ├── auth/            RequireAuth route guard
│   │   ├── customers/       Customer form
│   │   ├── dashboard/       Overview cards and charts
│   │   ├── layout/          App shell: sidebar, top bar, search, notifications, profile menu
│   │   ├── settings/        Settings sections
│   │   ├── tickets/         Ticket list, filters, conversation, side panels, forms
│   │   └── ui/              Shared primitives: Button, Card, Modal, FormField, Skeleton, …
│   ├── data/seed.ts         Fictional sample data (15 customers, 6 agents, 30 tickets)
│   ├── hooks/               URL-query state hook
│   ├── lib/                 Pure logic: metrics, analytics, filtering, CSV, backup, validation
│   ├── pages/               One component per route (lazy-loaded)
│   ├── services/storage.ts  localStorage load/save and data migration
│   ├── store/               Data, preferences and auth providers, reducer, hooks
│   ├── types/               Shared TypeScript types
│   ├── App.tsx              Routes
│   └── main.tsx             Entry point and providers
├── tests/e2e/               End-to-end suite (runner, helpers, specs)
├── vercel.json              Vercel build settings and SPA rewrite
└── package.json
```

## Business workflow

```mermaid
stateDiagram-v2
  [*] --> Open: Ticket created
  Open --> InProgress: Agent starts work
  Open --> Resolved
  InProgress --> Resolved: Issue fixed
  Resolved --> Closed: Confirmed / archived
  Resolved --> Open: Reopened
  Closed --> Open: Reopened
```

1. **Intake.** The admin logs a ticket for an existing customer (subject, description, category, priority, channel), optionally assigning an agent.
2. **Assignment.** Tickets are assigned or reassigned from the ticket, the agent profile (bulk assign) or when deleting an agent. Workload is compared with each agent's capacity.
3. **Work.** Replies and internal notes are added to the conversation. Replies are **local demo records only; nothing is emailed**. Status and priority changes are logged in the activity timeline and can raise in-app notifications.
4. **Resolution.** Moving a ticket to Resolved or Closed records the resolution time, which feeds resolution metrics. Reopening clears the resolution time and any rating.
5. **Reporting.** Overview and Analytics recalculate from the current data.

## Data model

```mermaid
erDiagram
  CUSTOMER ||--o{ TICKET : raises
  AGENT |o--o{ TICKET : "is assigned"
  DEPARTMENT ||--o{ AGENT : contains
  TICKET ||--o{ MESSAGE : has
  TICKET ||--o{ ACTIVITY : logs
```

| Entity | Key fields |
| --- | --- |
| `Customer` | `id` (CUS-001), name, unique email, phone, job title, company, location, plan (Starter / Growth / Enterprise), `createdAt` |
| `Agent` | `id` (AGT-01), name, email, `team` (department name), availability (online / away / offline), capacity |
| `Ticket` | `id` (TKT-1001), subject, description, `customerId`, `assigneeId` (nullable), status, priority, category, channel, `createdAt`, `updatedAt`, `resolvedAt`, `satisfaction` (1–5 or null) |
| `TicketMessage` | `id`, `ticketId`, kind (`reply` / `customer` / `note`), author, body, `createdAt` |
| `Activity` | `id`, type, `ticketId`, actor, message, `createdAt` |
| Departments | A list of unique names; an agent's `team` must match one |

Rules enforced:

- A customer cannot be deleted while they have tickets.
- An agent with tickets must have them reassigned first.
- A department in use cannot be deleted.
- Imported backups are validated for references, enums, dates and uniqueness before anything is replaced.

## Authentication (frontend-only demo)

| | |
| --- | --- |
| Email | `admin@supportdesk.demo` |
| Password | `SupportDesk@123` |

How it works:

- `/login` validates the form and compares the input with constants in `src/store/auth.ts`.
  - Email: case-insensitive.
  - Password: exact match.
- On success it stores `{ email, signedInAt }` under `supportdesk:session:v1` in `localStorage`. The password is never stored.
- Every admin route is wrapped in `RequireAuth`:
  - Visitors without a valid session are redirected to `/login`.
  - After signing in they return to the page they asked for.
- **Sign out** (profile menu) removes the session and returns to `/login`. Support data and preferences are kept.

**Limitations, stated plainly:**

- This is **not real security**. The credentials are visible in the bundle, and anyone can create the session key in DevTools.
- There is **no server-side authentication, no authorization and no user accounts**. All data is already in the browser.
- There is no registration, password reset, OTP or email verification, because there is no backend.
- Editing the admin profile in Settings does not change the sign-in credentials.

## Getting started

Requirements: **Node.js 20.19+ or 22.12+** (developed with Node 24) and npm.

```bash
npm install
npm run dev        # development server at http://localhost:5173
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm run test:e2e` | Build, then run the end-to-end suite |
| `npm run screenshots` | Regenerate `docs/screenshots` from the default sample data |

To start again from the original sample data, use **Settings → Data → Reset demo data**, or clear the site's storage in the browser.

## Testing

`tests/e2e` contains an end-to-end suite with no test-framework dependencies. It:

1. builds the app
2. serves `dist/` with `vite preview`
3. starts a headless Chrome or Edge
4. drives it over the DevTools protocol, printing one PASS/FAIL line per check

```bash
npm run test:e2e                  # build + all specs
npm run test:e2e -- auth tickets  # selected specs
npm run test:e2e -- --no-build    # reuse dist/
```

Specs:

- **auth:** login validation, protected routes, session persistence, logout
- **tickets, customers, agents:** CRUD, validation, relationships
- **integration:** cross-module flows
- **analytics:** figures recomputed independently and compared with the page and the CSV
- **settings:** profile, theme, notifications, departments, backup/restore, reset, migration
- **responsive:** desktop, tablet and mobile layouts, plus dark mode

Analytics expectations are recalculated by the test itself rather than hard-coded. See [tests/e2e/README.md](tests/e2e/README.md) for details.

The suite needs Node.js 22+ (for the built-in `WebSocket`) and Chrome, Edge or Chromium. Set `BROWSER_PATH` if the browser is not found automatically.

## Deployment (Vercel)

The repository includes [`vercel.json`](vercel.json):

- framework preset **Vite**, install command `npm ci`, build command `npm run build`, output directory `dist`
- a rewrite of every path to `/index.html`. Vercel serves real files first (JS, CSS, favicon), so client-side routes such as `/login`, `/tickets` or `/tickets/TKT-1001` load on direct navigation and on refresh.
- long-term caching for hashed files in `/assets`

Steps:

1. Push the repository to GitHub.
2. In Vercel, choose **Add New… → Project** and import the repository. The settings are read from `vercel.json`; leave the root directory as the repository root.
3. Keep the Node.js version at 20.x or newer in the project settings (Vite 8 needs Node 20.19+ or 22.12+).
4. Deploy.

No environment variables, secrets, serverless functions, databases or paid services are needed. The app makes no network requests and uses relative URLs only.

## Limitations

- **Frontend prototype only:**
  - no backend, database or API
  - only the demo authentication described above
  - no multi-user support or role-based access
- **Browser storage:**
  - Data lives in one browser's `localStorage`. It does not sync across browsers, devices or open tabs (apart from sign-in/out), and clearing site data erases it.
  - Use the JSON backup to move data.
- **No real communication:**
  - Replies are saved as local records and are never emailed.
  - Notifications are in-app only.
  - Customer messages in the sample data are fictional.
- **Customer satisfaction (CSAT):**
  - Ratings are fictional sample records.
  - There is no customer-facing portal or survey, so no real feedback is collected, and newly resolved tickets stay unrated. The app never generates ratings.
- **Reporting:**
  - Agent figures credit the current assignee only, with no assignment history.
  - All figures are based on the sample data.
- **Not production-ready:**
  - no server-side validation or security
  - no audit-proof storage
  - no monitoring
  - no load testing

## Future improvements

- Backend API and database, with real authentication (for example OAuth/OIDC) and role-based authorization
- Email and chat channel integration, so replies reach customers
- A customer portal with post-resolution satisfaction surveys (real CSAT)
- SLA targets with breach alerts, and assignment history for fairer agent reporting
- Multi-user collaboration with real-time updates
- Unit tests for the pure logic in `src/lib` alongside the end-to-end suite
- Attachments, canned responses and a knowledge base

## License

[MIT](LICENSE)
