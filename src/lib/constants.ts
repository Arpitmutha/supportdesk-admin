import type { AgentAvailability, CustomerPlan, TicketCategory, TicketChannel, TicketPriority, TicketStatus } from '../types'

export const STATUS_META: Record<TicketStatus, { label: string; color: string; badge: string; dot: string }> = {
  open: { label: 'Open', color: '#257de0', badge: 'bg-blue-50 text-blue-700 ring-blue-600/15', dot: 'bg-[#257de0]' },
  in_progress: { label: 'In Progress', color: '#f47230', badge: 'bg-orange-50 text-orange-700 ring-orange-600/15', dot: 'bg-[#f47230]' },
  resolved: { label: 'Resolved', color: '#00b894', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15', dot: 'bg-[#00b894]' },
  closed: { label: 'Closed', color: '#a3a3a3', badge: 'bg-slate-100 text-slate-600 ring-slate-500/15', dot: 'bg-[#a3a3a3]' },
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

/** The signed-in persona for this demo (there is no authentication). */
export const ADMIN = { name: 'Demo Admin', email: 'admin@supportdesk.example', role: 'Workspace administrator' }

export const PLANS: CustomerPlan[] = ['Starter', 'Growth', 'Enterprise']

export const PLAN_META: Record<CustomerPlan, { badge: string }> = {
  Starter: { badge: 'bg-slate-100 text-slate-700 ring-slate-500/15' },
  Growth: { badge: 'bg-sky-50 text-sky-700 ring-sky-600/15' },
  Enterprise: { badge: 'bg-violet-50 text-violet-700 ring-violet-600/15' },
}

/** Support departments an agent can belong to (stored in `Agent.team`). */
export const DEPARTMENTS = ['Tier 1 · General', 'Tier 2 · Technical', 'Billing & Accounts', 'Escalations'] as const

export const AVAILABILITIES: AgentAvailability[] = ['online', 'away', 'offline']

/** Bounds for an agent's active-ticket capacity. */
export const CAPACITY_RANGE = { min: 1, max: 50 }
