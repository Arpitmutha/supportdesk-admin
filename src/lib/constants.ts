import type { AgentAvailability, CustomerPlan, TicketCategory, TicketChannel, TicketPriority, TicketStatus } from '../types'

export const STATUS_META: Record<TicketStatus, { label: string; color: string; badge: string; dot: string }> = {
  open: { label: 'Open', color: 'var(--color-series-1)', badge: 'bg-blue-50 text-blue-700 ring-blue-600/15', dot: 'bg-series-1' },
  in_progress: { label: 'In Progress', color: 'var(--color-series-2)', badge: 'bg-orange-50 text-orange-700 ring-orange-600/15', dot: 'bg-series-2' },
  resolved: { label: 'Resolved', color: 'var(--color-series-3)', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15', dot: 'bg-series-3' },
  closed: { label: 'Closed', color: 'var(--color-series-neutral)', badge: 'bg-slate-100 text-slate-600 ring-slate-500/15', dot: 'bg-series-neutral' },
}

export const STATUS_ORDER: TicketStatus[] = ['open', 'in_progress', 'resolved', 'closed']

export const PRIORITY_META: Record<TicketPriority, { label: string; className: string; bars: number }> = {
  low: { label: 'Low', className: 'text-slate-500', bars: 1 },
  medium: { label: 'Medium', className: 'text-slate-700', bars: 2 },
  high: { label: 'High', className: 'text-orange-700', bars: 3 },
  urgent: { label: 'Urgent', className: 'text-red-700', bars: 4 },
}

export const PRIORITIES: TicketPriority[] = ['low', 'medium', 'high', 'urgent']
export const CATEGORIES: TicketCategory[] = ['Technical', 'Billing', 'Account', 'Feature Request', 'General']
export const CHANNELS: { value: TicketChannel; label: string }[] = [
  { value: 'email', label: 'Email' },
  { value: 'chat', label: 'Live chat' },
  { value: 'phone', label: 'Phone' },
  { value: 'portal', label: 'Customer portal' },
]

export const AVAILABILITY_META: Record<AgentAvailability, { label: string; dot: string }> = {
  online: { label: 'Online', dot: 'bg-emerald-500' },
  away: { label: 'Away', dot: 'bg-amber-400' },
  offline: { label: 'Offline', dot: 'bg-slate-300' },
}

/** Default local admin profile (there is no authentication); editable in Settings. */
export const ADMIN = { name: 'Demo Admin', email: 'admin@supportdesk.demo', role: 'Workspace administrator' }

export const APP_VERSION = '1.0.0'

/**
 * Shown wherever satisfaction figures appear. Ratings exist only in the seeded
 * sample data: there is no customer-facing portal, so nothing is ever collected
 * and the app never invents a rating for a newly resolved ticket.
 */
export const CSAT_NOTE =
  'Ratings are fictional sample records. SupportDesk has no customer portal, so it collects no real feedback and newly resolved tickets stay unrated.'
export const DEPARTMENT_NAME_MAX = 40

export const PLANS: CustomerPlan[] = ['Starter', 'Growth', 'Enterprise']

export const PLAN_META: Record<CustomerPlan, { badge: string }> = {
  Starter: { badge: 'bg-slate-100 text-slate-700 ring-slate-500/15' },
  Growth: { badge: 'bg-sky-50 text-sky-700 ring-sky-600/15' },
  Enterprise: { badge: 'bg-violet-50 text-violet-700 ring-violet-600/15' },
}

/** Support departments an agent can belong to (stored in `Agent.team`). */
/** Departments in fresh demo data; afterwards they are managed in Settings and stored with the data. */
export const DEPARTMENTS = ['Tier 1 · General', 'Tier 2 · Technical', 'Billing & Accounts', 'Escalations'] as const

export const AVAILABILITIES: AgentAvailability[] = ['online', 'away', 'offline']

/** Bounds for an agent's active-ticket capacity. */
export const CAPACITY_RANGE = { min: 1, max: 50 }
