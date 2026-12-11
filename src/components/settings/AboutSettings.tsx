import { APP_VERSION } from '../../lib/constants'
import { Card } from '../ui/Card'

const STACK = [
  ['React 19', 'User interface'],
  ['TypeScript', 'Type-safe application code'],
  ['Vite', 'Development server and production build'],
  ['Tailwind CSS 4', 'Styling, light and dark themes'],
  ['React Router 7', 'Pages and shareable URLs'],
  ['Recharts', 'Charts on Overview and Analytics'],
  ['Lucide', 'Icons'],
  ['localStorage', 'Browser-only persistence'],
]

const LIMITATIONS = [
  'No backend or database. Sign-in is frontend-only demo authentication with no real security, server-side checks or authorization.',
  'All customers, agents and tickets are fictional sample data.',
  'Replies are saved as local records only — no email or messages are sent.',
  'Notifications are in-app only; there are no emails or push notifications.',
  'Data does not sync between browsers, devices or open tabs.',
  'Agent figures credit the current assignee only; no assignment history is reported.',
  'Customer satisfaction ratings are fictional sample records. There is no customer portal, so no real feedback is collected and newly resolved tickets stay unrated.',
]

export function AboutSettings() {
  return (
    <Card title="About SupportDesk">
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
        <dt className="text-slate-500">Application</dt>
        <dd className="font-medium text-slate-900">SupportDesk – Customer Support and Ticket Management System</dd>
        <dt className="text-slate-500">Version</dt>
        <dd className="font-medium text-slate-900" data-testid="app-version">{APP_VERSION}</dd>
        <dt className="text-slate-500">Environment</dt>
        <dd className="text-slate-700">Demo prototype for an internship project. Runs entirely in the browser.</dd>
      </dl>

      <h3 className="mt-6 text-sm font-semibold text-slate-900">Technology</h3>
      <ul className="mt-2 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
        {STACK.map(([name, role]) => (
          <li key={name} className="flex justify-between gap-3 border-b border-slate-100 pb-1.5">
            <span className="font-medium text-slate-800">{name}</span>
            <span className="text-right text-xs text-slate-500">{role}</span>
          </li>
        ))}
      </ul>

      <h3 className="mt-6 text-sm font-semibold text-slate-900">Current limitations</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
        {LIMITATIONS.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </Card>
  )
}
