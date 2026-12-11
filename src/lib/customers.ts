import type { Customer, CustomerPlan } from '../types'
import { paramReader, serializeParams, matchesText, type SortDir } from './collection'
import { PLANS } from './constants'
import { toCsv } from './csv'
import { EMPTY_CUSTOMER_SUMMARY, type CustomerSummary } from './metrics'

export type CustomerSortKey = 'name' | 'company' | 'plan' | 'total' | 'active' | 'registered'
export type CustomerActivity = 'all' | 'active' | 'resolved' | 'none'

export interface CustomerQuery {
  q: string
  plan: CustomerPlan | 'all'
  /** active = has open/in-progress tickets; resolved = has resolved tickets; none = no tickets */
  activity: CustomerActivity
  sort: CustomerSortKey
  dir: SortDir
  page: number
  size: number
}

export const CUSTOMER_SORTS: { key: CustomerSortKey; label: string; defaultDir: SortDir }[] = [
  { key: 'name', label: 'Name', defaultDir: 'asc' },
  { key: 'company', label: 'Company', defaultDir: 'asc' },
  { key: 'plan', label: 'Plan', defaultDir: 'desc' },
  { key: 'total', label: 'Total tickets', defaultDir: 'desc' },
  { key: 'active', label: 'Active tickets', defaultDir: 'desc' },
  { key: 'registered', label: 'Registered', defaultDir: 'desc' },
]

export const ACTIVITY_OPTIONS: { value: CustomerActivity; label: string }[] = [
  { value: 'all', label: 'All customers' },
  { value: 'active', label: 'With active tickets' },
  { value: 'resolved', label: 'With resolved tickets' },
  { value: 'none', label: 'No tickets yet' },
]

export const DEFAULT_CUSTOMER_QUERY: CustomerQuery = { q: '', plan: 'all', activity: 'all', sort: 'name', dir: 'asc', page: 1, size: 10 }

export function parseCustomerQuery(params: URLSearchParams): CustomerQuery {
  const read = paramReader(params)
  return {
    q: read.text('q'),
    plan: read.pick('plan', ['all', ...PLANS], 'all'),
    activity: read.pick('activity', ACTIVITY_OPTIONS.map((o) => o.value), 'all'),
    sort: read.pick('sort', CUSTOMER_SORTS.map((s) => s.key), DEFAULT_CUSTOMER_QUERY.sort),
    dir: read.pick('dir', ['asc', 'desc'], DEFAULT_CUSTOMER_QUERY.dir),
    page: read.positiveInt('page', 1),
    size: read.pageSize(),
  }
}

export const serializeCustomerQuery = (query: CustomerQuery) => serializeParams(query, DEFAULT_CUSTOMER_QUERY)

export const customerFiltersActive = (q: CustomerQuery) => q.q.trim() !== '' || q.plan !== 'all' || q.activity !== 'all'

type Summaries = Map<string, CustomerSummary>
const summaryOf = (summaries: Summaries, id: string) => summaries.get(id) ?? EMPTY_CUSTOMER_SUMMARY

export function filterCustomers(customers: Customer[], query: CustomerQuery, summaries: Summaries): Customer[] {
  return customers.filter((c) => {
    if (query.plan !== 'all' && c.plan !== query.plan) return false
    const s = summaryOf(summaries, c.id)
    if (query.activity === 'active' && s.active === 0) return false
    if (query.activity === 'resolved' && s.resolved === 0) return false
    if (query.activity === 'none' && s.total > 0) return false
    return matchesText(query.q, c.id, c.name, c.email, c.company)
  })
}

export function sortCustomers(customers: Customer[], sort: CustomerSortKey, dir: SortDir, summaries: Summaries): Customer[] {
  const factor = dir === 'asc' ? 1 : -1
  const compare = (a: Customer, b: Customer): number => {
    switch (sort) {
      case 'name':
        return a.name.localeCompare(b.name)
      case 'company':
        return a.company.localeCompare(b.company)
      case 'plan':
        return PLANS.indexOf(a.plan) - PLANS.indexOf(b.plan)
      case 'total':
        return summaryOf(summaries, a.id).total - summaryOf(summaries, b.id).total
      case 'active':
        return summaryOf(summaries, a.id).active - summaryOf(summaries, b.id).active
      case 'registered':
        return a.createdAt.localeCompare(b.createdAt)
    }
  }
  return [...customers].sort((a, b) => compare(a, b) * factor || a.name.localeCompare(b.name))
}

export function customersToCsv(customers: Customer[], summaries: Summaries): string {
  const headers = ['Customer ID', 'Name', 'Job title', 'Company', 'Email', 'Phone', 'Location', 'Plan', 'Total tickets', 'Active tickets', 'Resolved tickets', 'Registered']
  return toCsv(
    headers,
    customers.map((c) => {
      const s = summaryOf(summaries, c.id)
      return [c.id, c.name, c.jobTitle ?? '', c.company, c.email, c.phone ?? '', c.location ?? '', c.plan, s.total, s.active, s.resolved, c.createdAt]
    }),
  )
}
