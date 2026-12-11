import type { Agent, Ticket, TicketCategory, TicketPriority, TicketStatus } from '../types'
import { paramReader, serializeParams } from './collection'
import { CATEGORIES, PRIORITIES, PRIORITY_META, STATUS_META, STATUS_ORDER } from './constants'
import { toCsv } from './csv'
import { formatHours } from './format'
import { averageResolutionHours, csatScore, isActive, isDone } from './metrics'

/**
 * Analytics report semantics (shown to users in "How these figures are calculated"):
 *
 *  • The report covers the TICKET SET: tickets whose createdAt falls in the selected period and that
 *    match the category and agent filters. Every figure below is computed from that set only.
 *  • Resolution figures use each ticket's resolvedAt (set when it is resolved or closed).
 *  • Backlog, ageing and workload describe the ticket set as it stands now (current status and assignee).
 *  • Agent filters and agent figures use the CURRENT assignee — earlier assignees are not credited.
 *
 * Periods are whole local calendar days: "Last 7 days" is today plus the 6 days before it.
 */

const DAY = 86_400_000

export type RangeKey = '7d' | '30d' | '90d' | 'all' | 'custom'
export const RANGES: { key: RangeKey; label: string; days?: number }[] = [
  { key: '7d', label: 'Last 7 days', days: 7 },
  { key: '30d', label: 'Last 30 days', days: 30 },
  { key: '90d', label: 'Last 90 days', days: 90 },
  { key: 'all', label: 'All time' },
  { key: 'custom', label: 'Custom' },
]

export interface AnalyticsQuery {
  range: RangeKey
  /** YYYY-MM-DD, used when range is "custom" */
  from: string
  to: string
  category: 'all' | TicketCategory
  /** 'all', 'unassigned' or an agent ID */
  agent: string
}

export const DEFAULT_ANALYTICS_QUERY: AnalyticsQuery = { range: '30d', from: '', to: '', category: 'all', agent: 'all' }

export function parseAnalyticsQuery(params: URLSearchParams): AnalyticsQuery {
  const read = paramReader(params)
  const range = read.pick('range', RANGES.map((r) => r.key), DEFAULT_ANALYTICS_QUERY.range)
  return {
    range,
    from: range === 'custom' ? read.text('from') : '',
    to: range === 'custom' ? read.text('to') : '',
    category: read.pick('category', ['all', ...CATEGORIES], 'all'),
    agent: read.text('agent') || 'all',
  }
}

export const serializeAnalyticsQuery = (q: AnalyticsQuery) => serializeParams(q, DEFAULT_ANALYTICS_QUERY)

export const analyticsFiltersActive = (q: AnalyticsQuery) =>
  q.range !== DEFAULT_ANALYTICS_QUERY.range || q.category !== 'all' || q.agent !== 'all'

// ---------------------------------------------------------------------------- Periods

export const startOfDay = (t: number) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
const addDays = (t: number, days: number) => {
  const d = new Date(t)
  d.setDate(d.getDate() + days)
  return d.getTime()
}
/** Local YYYY-MM-DD for <input type="date"> */
export function toDateInput(t: number): string {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function fromDateInput(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return d.getMonth() === Number(m[2]) - 1 ? d.getTime() : null
}

export interface Period {
  /** Inclusive start (local midnight); null = from the first ticket */
  start: number | null
  /** Exclusive end (local midnight after the last day) */
  end: number
  label: string
  error?: string
}

const fmtDay = (t: number) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function resolvePeriod(q: AnalyticsQuery, now = Date.now()): Period {
  const tomorrow = addDays(startOfDay(now), 1)
  const preset = RANGES.find((r) => r.key === q.range)
  if (preset?.days) {
    const start = addDays(tomorrow, -preset.days)
    return { start, end: tomorrow, label: `${fmtDay(start)} – ${fmtDay(now)}` }
  }
  if (q.range === 'custom') {
    const from = fromDateInput(q.from)
    const to = fromDateInput(q.to)
    if (from === null || to === null) return { start: null, end: tomorrow, label: 'Custom range', error: 'Choose both a start and an end date.' }
    if (from > to) return { start: null, end: tomorrow, label: 'Custom range', error: 'The start date must be on or before the end date.' }
    return { start: from, end: addDays(to, 1), label: from === to ? fmtDay(from) : `${fmtDay(from)} – ${fmtDay(to)}` }
  }
  return { start: null, end: tomorrow, label: 'All time' }
}

// ---------------------------------------------------------------------------- Report

export interface Kpis {
  total: number
  resolved: number
  /** resolved ÷ total, as a percentage */
  resolutionRate: number | null
  avgResolutionHours: number | null
  backlog: number
  csat: number | null
  ratings: number
}

export interface TrendPoint {
  label: string
  rangeLabel: string
  created: number
  resolved: number
}

export interface Slice<K extends string = string> {
  key: K
  label: string
  count: number
  percent: number
}

export interface AgentRow {
  id: string
  name: string
  team: string
  assigned: number
  resolved: number
  resolutionRate: number | null
  avgResolutionHours: number | null
  csat: number | null
  ratings: number
  active: number
}

export interface WorkloadRow {
  id: string | null
  name: string
  active: number
  capacity: number | null
  share: number
}

export interface Report {
  period: Period
  tickets: Ticket[]
  kpis: Kpis
  trend: { points: TrendPoint[]; granularity: 'day' | 'week' | 'month'; resolvedAfterPeriod: number }
  status: Slice<TicketStatus>[]
  category: Slice<TicketCategory>[]
  priority: Slice<TicketPriority>[]
  satisfaction: { slices: Slice<string>[]; average: number | null; ratings: number }
  agents: AgentRow[]
  ageing: { slices: Slice<string>[]; oldest: Ticket | null; medianDays: number | null }
  workload: WorkloadRow[]
}

const pct = (n: number, of: number) => (of ? (n / of) * 100 : 0)
const slices = <K extends string>(items: { key: K; label: string }[], count: (key: K) => number, total: number): Slice<K>[] =>
  items.map(({ key, label }) => {
    const c = count(key)
    return { key, label, count: c, percent: pct(c, total) }
  })

export const AGE_BUCKETS = [
  { key: 'lt1', label: 'Under 1 day', max: 1 },
  { key: '1to3', label: '1–3 days', max: 3 },
  { key: '3to7', label: '3–7 days', max: 7 },
  { key: '7to14', label: '7–14 days', max: 14 },
  { key: '14to30', label: '14–30 days', max: 30 },
  { key: 'gt30', label: 'Over 30 days', max: Infinity },
]

function matchesFilters(t: Ticket, q: AnalyticsQuery) {
  if (q.category !== 'all' && t.category !== q.category) return false
  if (q.agent === 'unassigned') return t.assigneeId === null
  if (q.agent !== 'all') return t.assigneeId === q.agent
  return true
}

function buildTrend(set: Ticket[], filtered: Ticket[], period: Period, now: number): Report['trend'] {
  const firstCreated = filtered.reduce((min, t) => Math.min(min, new Date(t.createdAt).getTime()), Infinity)
  const start = period.start ?? (Number.isFinite(firstCreated) ? startOfDay(firstCreated) : startOfDay(now))
  const end = period.end
  const days = Math.round((end - start) / DAY)
  const granularity = days <= 31 ? 'day' : days <= 182 ? 'week' : 'month'

  const bounds: { from: number; to: number }[] = []
  for (let from = start; from < end; ) {
    const to = granularity === 'day' ? addDays(from, 1) : granularity === 'week' ? addDays(from, 7) : (() => {
      const d = new Date(from)
      return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()
    })()
    bounds.push({ from, to: Math.min(to, end) })
    from = to
  }

  const short = (t: number) => new Date(t).toLocaleDateString('en-IN', granularity === 'month' ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' })
  const points = bounds.map(({ from, to }) => {
    const inBucket = (iso: string | null) => {
      if (!iso) return false
      const t = new Date(iso).getTime()
      return t >= from && t < to
    }
    const lastDay = addDays(to, -1)
    return {
      label: short(from),
      rangeLabel: granularity === 'day' ? fmtDay(from) : `${fmtDay(from)} – ${fmtDay(Math.max(from, lastDay))}`,
      created: set.filter((t) => inBucket(t.createdAt)).length,
      resolved: set.filter((t) => inBucket(t.resolvedAt)).length,
    }
  })
  const resolvedAfterPeriod = set.filter((t) => t.resolvedAt && new Date(t.resolvedAt).getTime() >= end).length
  return { points, granularity, resolvedAfterPeriod }
}

export function buildReport(allTickets: Ticket[], agents: Agent[], q: AnalyticsQuery, now = Date.now()): Report {
  const period = resolvePeriod(q, now)
  const filtered = allTickets.filter((t) => matchesFilters(t, q))
  const tickets = period.error
    ? []
    : filtered.filter((t) => {
        const created = new Date(t.createdAt).getTime()
        return (period.start === null || created >= period.start) && created < period.end
      })

  const done = tickets.filter(isDone)
  const active = tickets.filter(isActive)
  const csat = csatScore(tickets)
  const total = tickets.length

  const kpis: Kpis = {
    total,
    resolved: done.length,
    resolutionRate: total ? pct(done.length, total) : null,
    avgResolutionHours: averageResolutionHours(done),
    backlog: active.length,
    csat: csat.score,
    ratings: csat.responses,
  }

  const ratings = tickets.map((t) => t.satisfaction).filter((r): r is number => r !== null)
  const satisfaction = {
    slices: slices([5, 4, 3, 2, 1].map((r) => ({ key: String(r), label: `${r} star${r === 1 ? '' : 's'}` })), (k) => ratings.filter((r) => r === Number(k)).length, ratings.length),
    average: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
    ratings: ratings.length,
  }

  const ages = active.map((t) => ({ t, days: (now - new Date(t.createdAt).getTime()) / DAY })).sort((a, b) => a.days - b.days)
  let lower = 0
  const ageSlices = AGE_BUCKETS.map((b) => {
    const c = ages.filter((a) => a.days >= lower && a.days < b.max).length
    lower = b.max
    return { key: b.key, label: b.label, count: c, percent: pct(c, ages.length) }
  })
  const median = ages.length ? (ages.length % 2 ? ages[(ages.length - 1) / 2].days : (ages[ages.length / 2 - 1].days + ages[ages.length / 2].days) / 2) : null

  const scopedAgents = q.agent === 'all' ? agents : q.agent === 'unassigned' ? [] : agents.filter((a) => a.id === q.agent)
  const agentRows: AgentRow[] = scopedAgents
    .map((a) => {
      const mine = tickets.filter((t) => t.assigneeId === a.id)
      const resolved = mine.filter(isDone)
      const c = csatScore(mine)
      return {
        id: a.id,
        name: a.name,
        team: a.team,
        assigned: mine.length,
        resolved: resolved.length,
        resolutionRate: mine.length ? pct(resolved.length, mine.length) : null,
        avgResolutionHours: averageResolutionHours(resolved),
        csat: c.score,
        ratings: c.responses,
        active: mine.filter(isActive).length,
      }
    })
    .sort((a, b) => b.assigned - a.assigned || b.resolved - a.resolved || a.name.localeCompare(b.name))

  const workload: WorkloadRow[] = [
    ...scopedAgents.map((a) => {
      const n = active.filter((t) => t.assigneeId === a.id).length
      return { id: a.id, name: a.name, active: n, capacity: a.capacity, share: pct(n, active.length) }
    }),
    ...(q.agent === 'all' || q.agent === 'unassigned'
      ? [{ id: null, name: 'Unassigned', active: active.filter((t) => !t.assigneeId).length, capacity: null, share: pct(active.filter((t) => !t.assigneeId).length, active.length) }]
      : []),
  ].sort((a, b) => b.active - a.active || a.name.localeCompare(b.name))

  return {
    period,
    tickets,
    kpis,
    trend: buildTrend(tickets, filtered, period, now),
    status: slices(STATUS_ORDER.map((s) => ({ key: s, label: STATUS_META[s].label })), (k) => tickets.filter((t) => t.status === k).length, total),
    category: slices(CATEGORIES.map((c) => ({ key: c, label: c })), (k) => tickets.filter((t) => t.category === k).length, total),
    priority: slices([...PRIORITIES].reverse().map((p) => ({ key: p, label: PRIORITY_META[p].label })), (k) => tickets.filter((t) => t.priority === k).length, total),
    satisfaction,
    agents: agentRows,
    ageing: { slices: ageSlices, oldest: ages.length ? ages[ages.length - 1].t : null, medianDays: median },
    workload,
  }
}

// ---------------------------------------------------------------------------- Display + export

/** Shared by the page and the CSV so exported figures read exactly as displayed. */
export const formatPercent = (n: number | null) => (n === null ? '—' : `${Math.round(n)}%`)
export const formatAverage = (n: number | null) => (n === null ? '—' : n.toFixed(1))
export const formatDays = (d: number | null) => (d === null ? '—' : d < 1 ? `${Math.round(d * 24)}h` : `${d.toFixed(1).replace(/\.0$/, '')}d`)

export function describeFilters(q: AnalyticsQuery, agents: Agent[]) {
  const agent = q.agent === 'all' ? 'All agents' : q.agent === 'unassigned' ? 'Unassigned' : (agents.find((a) => a.id === q.agent)?.name ?? q.agent)
  return { category: q.category === 'all' ? 'All categories' : q.category, agent }
}

/** One long table (Section, Item, Metric, Value) that mirrors every block on the page. */
export function reportToCsv(report: Report, q: AnalyticsQuery, agents: Agent[], generatedAt = new Date()): string {
  const { kpis } = report
  const f = describeFilters(q, agents)
  const rows: (string | number)[][] = [
    ['Report', 'Period', 'Tickets created', report.period.label],
    ['Report', 'Filter', 'Category', f.category],
    ['Report', 'Filter', 'Agent (current assignee)', f.agent],
    ['Report', 'Generated', 'Local time', generatedAt.toLocaleString('en-IN')],
    ['KPI', 'Total tickets', 'Count', kpis.total],
    ['KPI', 'Resolved tickets', 'Count', kpis.resolved],
    ['KPI', 'Resolution rate', 'Percent', formatPercent(kpis.resolutionRate)],
    ['KPI', 'Average resolution time', 'Duration', formatHours(kpis.avgResolutionHours)],
    ['KPI', 'Average resolution time', 'Hours', kpis.avgResolutionHours === null ? '' : Number(kpis.avgResolutionHours.toFixed(1))],
    ['KPI', 'Active backlog', 'Count', kpis.backlog],
    ['KPI', 'Customer satisfaction (CSAT)', 'Percent', formatPercent(kpis.csat)],
    ['KPI', 'Customer satisfaction (CSAT)', 'Ratings', kpis.ratings],
  ]
  for (const p of report.trend.points) {
    rows.push(['Trend', p.rangeLabel, 'Created', p.created], ['Trend', p.rangeLabel, 'Resolved', p.resolved])
  }
  const dist = (section: string, list: Slice[]) => {
    for (const sl of list) rows.push([section, sl.label, 'Tickets', sl.count], [section, sl.label, 'Share', formatPercent(sl.percent)])
  }
  dist('Status', report.status)
  dist('Category', report.category)
  dist('Priority', report.priority)
  for (const sl of report.satisfaction.slices) rows.push(['Satisfaction', sl.label, 'Ratings', sl.count])
  rows.push(['Satisfaction', 'Average rating', 'Out of 5', formatAverage(report.satisfaction.average)])
  for (const a of report.agents) {
    rows.push(
      ['Agent performance', a.name, 'Assigned', a.assigned],
      ['Agent performance', a.name, 'Resolved', a.resolved],
      ['Agent performance', a.name, 'Resolution rate', formatPercent(a.resolutionRate)],
      ['Agent performance', a.name, 'Average resolution time', formatHours(a.avgResolutionHours)],
      ['Agent performance', a.name, 'CSAT', formatPercent(a.csat)],
      ['Agent performance', a.name, 'Ratings', a.ratings],
      ['Agent performance', a.name, 'Active', a.active],
    )
  }
  for (const sl of report.ageing.slices) rows.push(['Backlog ageing', sl.label, 'Active tickets', sl.count])
  rows.push(['Backlog ageing', 'Median age', 'Days', formatDays(report.ageing.medianDays)])
  for (const w of report.workload) {
    rows.push(['Workload', w.name, 'Active tickets', w.active], ['Workload', w.name, 'Share of backlog', formatPercent(w.share)])
    if (w.capacity !== null) rows.push(['Workload', w.name, 'Capacity', w.capacity])
  }
  return toCsv(['Section', 'Item', 'Metric', 'Value'], rows)
}
