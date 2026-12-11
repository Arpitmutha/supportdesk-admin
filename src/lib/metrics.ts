import type { Agent, Ticket, TicketStatus } from '../types'
import { STATUS_ORDER } from './constants'

/**
 * Pure functions that derive every dashboard statistic from stored data.
 * Nothing here is hard-coded: change the data and every figure follows.
 */

const HOUR = 3_600_000
const DAY = 24 * HOUR

export const isActive = (t: Ticket) => t.status === 'open' || t.status === 'in_progress'
export const isDone = (t: Ticket) => t.status === 'resolved' || t.status === 'closed'

function resolutionHours(t: Ticket): number | null {
  if (!t.resolvedAt) return null
  return (new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime()) / HOUR
}

function average(values: number[]): number | null {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
}

export function countByStatus(tickets: Ticket[]): Record<TicketStatus, number> {
  const counts: Record<TicketStatus, number> = { open: 0, in_progress: 0, resolved: 0, closed: 0 }
  for (const t of tickets) counts[t.status]++
  return counts
}

export function averageResolutionHours(tickets: Ticket[]): number | null {
  return average(tickets.map(resolutionHours).filter((h): h is number => h !== null))
}

/** CSAT = share of ratings that are 4 or 5, as a percentage. */
export function csatScore(tickets: Ticket[]): { score: number | null; responses: number } {
  const ratings = tickets.map((t) => t.satisfaction).filter((r): r is number => r !== null)
  if (!ratings.length) return { score: null, responses: 0 }
  return { score: (ratings.filter((r) => r >= 4).length / ratings.length) * 100, responses: ratings.length }
}

function inWindow(iso: string | null, start: number, end: number): boolean {
  if (!iso) return false
  const t = new Date(iso).getTime()
  return t >= start && t < end
}

export interface PeriodComparison {
  current: number
  previous: number
  /** Percentage change, or null when the previous period is empty */
  change: number | null
}

/** Compares a count in the last `days` days with the `days` days before that. */
export function comparePeriods(
  tickets: Ticket[],
  pick: (t: Ticket) => string | null,
  days = 7,
  now = Date.now(),
): PeriodComparison {
  const span = days * DAY
  const current = tickets.filter((t) => inWindow(pick(t), now - span, now)).length
  const previous = tickets.filter((t) => inWindow(pick(t), now - 2 * span, now - span)).length
  return { current, previous, change: previous ? ((current - previous) / previous) * 100 : null }
}

export interface VolumePoint {
  label: string
  rangeLabel: string
  created: number
  resolved: number
}

/** Created vs resolved tickets, bucketed by day or by week, ending today. */
export function ticketVolume(tickets: Ticket[], granularity: 'day' | 'week', buckets: number, now = Date.now()): VolumePoint[] {
  const end = new Date(now)
  end.setHours(24, 0, 0, 0) // start of tomorrow
  const size = granularity === 'day' ? DAY : 7 * DAY
  const points: VolumePoint[] = []
  const fmt = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

  for (let i = buckets - 1; i >= 0; i--) {
    const bucketEnd = end.getTime() - i * size
    const bucketStart = bucketEnd - size
    const startDate = new Date(bucketStart)
    const lastDay = new Date(bucketEnd - DAY)
    points.push({
      label: fmt(startDate),
      rangeLabel: granularity === 'day' ? fmt(startDate) : `${fmt(startDate)} – ${fmt(lastDay)}`,
      created: tickets.filter((t) => inWindow(t.createdAt, bucketStart, bucketEnd)).length,
      resolved: tickets.filter((t) => inWindow(t.resolvedAt, bucketStart, bucketEnd)).length,
    })
  }
  return points
}

export interface StatusSlice {
  status: TicketStatus
  count: number
  percent: number
}

export function statusDistribution(tickets: Ticket[]): StatusSlice[] {
  const counts = countByStatus(tickets)
  const total = tickets.length || 1
  return STATUS_ORDER.map((status) => ({ status, count: counts[status], percent: (counts[status] / total) * 100 }))
}

export interface AgentWorkload {
  agent: Agent
  active: number
  open: number
  inProgress: number
  resolved: number
  utilization: number
  avgResolutionHours: number | null
  csat: number | null
  /** Number of satisfaction ratings behind `csat` */
  ratings: number
}

export function agentWorkload(tickets: Ticket[], agents: Agent[]): AgentWorkload[] {
  return agents
    .map((agent) => {
      const mine = tickets.filter((t) => t.assigneeId === agent.id)
      const counts = countByStatus(mine)
      const active = counts.open + counts.in_progress
      const satisfaction = csatScore(mine)
      return {
        agent,
        active,
        open: counts.open,
        inProgress: counts.in_progress,
        resolved: counts.resolved + counts.closed,
        utilization: agent.capacity ? (active / agent.capacity) * 100 : 0,
        avgResolutionHours: averageResolutionHours(mine),
        csat: satisfaction.score,
        ratings: satisfaction.responses,
      }
    })
    .sort((a, b) => b.active - a.active || b.resolved - a.resolved)
}

export function unassignedActive(tickets: Ticket[]): number {
  return tickets.filter((t) => isActive(t) && !t.assigneeId).length
}

export interface CustomerSummary {
  total: number
  active: number
  resolved: number
  csat: number | null
  ratings: number
  /** Most recent ticket update, or null when the customer has no tickets */
  lastActivityAt: string | null
}

/** Support figures per customer id, computed in one pass over the tickets. */
export function customerSummaries(tickets: Ticket[]): Map<string, CustomerSummary> {
  const grouped = new Map<string, Ticket[]>()
  for (const t of tickets) grouped.set(t.customerId, [...(grouped.get(t.customerId) ?? []), t])
  const result = new Map<string, CustomerSummary>()
  for (const [id, mine] of grouped) {
    const satisfaction = csatScore(mine)
    result.set(id, {
      total: mine.length,
      active: mine.filter(isActive).length,
      resolved: mine.filter(isDone).length,
      csat: satisfaction.score,
      ratings: satisfaction.responses,
      lastActivityAt: mine.reduce<string | null>((latest, t) => (!latest || t.updatedAt > latest ? t.updatedAt : latest), null),
    })
  }
  return result
}

export const EMPTY_CUSTOMER_SUMMARY: CustomerSummary = { total: 0, active: 0, resolved: 0, csat: null, ratings: 0, lastActivityAt: null }
