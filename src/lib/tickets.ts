import type { Agent, Customer, Ticket, TicketCategory, TicketPriority, TicketStatus } from '../types'
import { PRIORITIES, PRIORITY_META, STATUS_META, STATUS_ORDER } from './constants'
import { toCsv } from './csv'

/** Value used in the assignee filter for tickets with no agent. */
export const UNASSIGNED = 'unassigned'

export type SortKey = 'created' | 'updated' | 'priority' | 'status' | 'subject'
export type SortDir = 'asc' | 'desc'

export interface TicketQuery {
  q: string
  status: TicketStatus | 'all'
  priority: TicketPriority | 'all'
  category: TicketCategory | 'all'
  /** agent id, UNASSIGNED, or 'all' */
  assignee: string
  sort: SortKey
  dir: SortDir
  page: number
  size: number
}

export const PAGE_SIZES = [10, 25, 50]

export const SORT_OPTIONS: { key: SortKey; label: string; defaultDir: SortDir }[] = [
  { key: 'created', label: 'Created', defaultDir: 'desc' },
  { key: 'updated', label: 'Last updated', defaultDir: 'desc' },
  { key: 'priority', label: 'Priority', defaultDir: 'desc' },
  { key: 'status', label: 'Status', defaultDir: 'asc' },
  { key: 'subject', label: 'Subject', defaultDir: 'asc' },
]

export const DEFAULT_QUERY: TicketQuery = {
  q: '',
  status: 'all',
  priority: 'all',
  category: 'all',
  assignee: 'all',
  sort: 'created',
  dir: 'desc',
  page: 1,
  size: 10,
}

/** Reads a query from URL search params, ignoring anything invalid. */
export function parseQuery(params: URLSearchParams): TicketQuery {
  const pick = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
    const v = params.get(key) as T | null
    return v && allowed.includes(v) ? v : fallback
  }
  const num = (key: string, fallback: number) => {
    const n = Number(params.get(key))
    return Number.isInteger(n) && n > 0 ? n : fallback
  }
  return {
    q: params.get('q') ?? '',
    status: pick('status', ['all', ...STATUS_ORDER], 'all'),
    priority: pick('priority', ['all', ...PRIORITIES], 'all'),
    category: pick('category', ['all', 'Technical', 'Billing', 'Account', 'Feature Request', 'General'], 'all'),
    assignee: params.get('assignee') ?? 'all',
    sort: pick('sort', SORT_OPTIONS.map((o) => o.key), DEFAULT_QUERY.sort),
    dir: pick('dir', ['asc', 'desc'], DEFAULT_QUERY.dir),
    page: num('page', 1),
    size: PAGE_SIZES.includes(num('size', 10)) ? num('size', 10) : 10,
  }
}

/** Writes only non-default values, so URLs stay short and shareable. */
export function serializeQuery(query: TicketQuery): URLSearchParams {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query) as [keyof TicketQuery, string | number][]) {
    if (value !== DEFAULT_QUERY[key] && value !== '') params.set(key, String(value))
  }
  return params
}

export function hasActiveFilters(query: TicketQuery): boolean {
  return query.q.trim() !== '' || query.priority !== 'all' || query.category !== 'all' || query.assignee !== 'all' || query.status !== 'all'
}

interface Lookups {
  customerById: Map<string, Customer>
  agentById: Map<string, Agent>
}

/** Applies search and every filter except status (status tabs show counts across statuses). */
export function filterTickets(tickets: Ticket[], query: TicketQuery, { customerById }: Lookups, includeStatus = true): Ticket[] {
  const q = query.q.trim().toLowerCase()
  return tickets.filter((t) => {
    if (includeStatus && query.status !== 'all' && t.status !== query.status) return false
    if (query.priority !== 'all' && t.priority !== query.priority) return false
    if (query.category !== 'all' && t.category !== query.category) return false
    if (query.assignee === UNASSIGNED ? t.assigneeId !== null : query.assignee !== 'all' && t.assigneeId !== query.assignee) return false
    if (!q) return true
    const customer = customerById.get(t.customerId)
    return [t.id, t.subject, customer?.name ?? '', customer?.company ?? ''].some((f) => f.toLowerCase().includes(q))
  })
}

const priorityRank = (p: TicketPriority) => PRIORITIES.indexOf(p)
const statusRank = (s: TicketStatus) => STATUS_ORDER.indexOf(s)

export function sortTickets(tickets: Ticket[], sort: SortKey, dir: SortDir): Ticket[] {
  const factor = dir === 'asc' ? 1 : -1
  const compare = (a: Ticket, b: Ticket): number => {
    switch (sort) {
      case 'created':
        return a.createdAt.localeCompare(b.createdAt)
      case 'updated':
        return a.updatedAt.localeCompare(b.updatedAt)
      case 'priority':
        return priorityRank(a.priority) - priorityRank(b.priority)
      case 'status':
        return statusRank(a.status) - statusRank(b.status)
      case 'subject':
        return a.subject.localeCompare(b.subject)
    }
  }
  // Ties fall back to newest first so the order is stable and predictable.
  return [...tickets].sort((a, b) => compare(a, b) * factor || b.createdAt.localeCompare(a.createdAt))
}

export function paginate<T>(items: T[], page: number, size: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(Math.max(1, page), pageCount)
  const start = (current - 1) * size
  return { items: items.slice(start, start + size), page: current, pageCount, start, end: Math.min(start + size, items.length), total: items.length }
}

export function ticketsToCsv(tickets: Ticket[], { customerById, agentById }: Lookups): string {
  const headers = ['Ticket ID', 'Subject', 'Status', 'Priority', 'Category', 'Channel', 'Customer', 'Company', 'Customer email', 'Assignee', 'Created', 'Last updated', 'Resolved', 'Satisfaction (1-5)']
  const rows = tickets.map((t) => {
    const c = customerById.get(t.customerId)
    return [
      t.id,
      t.subject,
      STATUS_META[t.status].label,
      PRIORITY_META[t.priority].label,
      t.category,
      t.channel,
      c?.name ?? '',
      c?.company ?? '',
      c?.email ?? '',
      t.assigneeId ? (agentById.get(t.assigneeId)?.name ?? '') : 'Unassigned',
      t.createdAt,
      t.updatedAt,
      t.resolvedAt ?? '',
      t.satisfaction ?? '',
    ]
  })
  return toCsv(headers, rows)
}
