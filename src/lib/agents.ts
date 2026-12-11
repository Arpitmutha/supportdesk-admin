import type { AgentAvailability } from '../types'
import { matchesText, paramReader, serializeParams, type SortDir } from './collection'
import { AVAILABILITIES } from './constants'
import type { AgentWorkload } from './metrics'

export type AgentSortKey = 'name' | 'active' | 'resolved' | 'workload'
export type WorkloadFilter = 'all' | 'available' | 'capacity'

export interface AgentQuery {
  q: string
  department: string
  availability: AgentAvailability | 'all'
  workload: WorkloadFilter
  sort: AgentSortKey
  dir: SortDir
}

export const AGENT_SORTS: { key: AgentSortKey; label: string; defaultDir: SortDir }[] = [
  { key: 'name', label: 'Name', defaultDir: 'asc' },
  { key: 'active', label: 'Active tickets', defaultDir: 'desc' },
  { key: 'resolved', label: 'Resolved tickets', defaultDir: 'desc' },
  { key: 'workload', label: 'Workload', defaultDir: 'desc' },
]

export const DEFAULT_AGENT_QUERY: AgentQuery = { q: '', department: 'all', availability: 'all', workload: 'all', sort: 'name', dir: 'asc' }

export function parseAgentQuery(params: URLSearchParams): AgentQuery {
  const read = paramReader(params)
  return {
    q: read.text('q'),
    // Departments are user-managed; an unknown name simply matches no agents.
    department: read.text('department') || 'all',
    availability: read.pick('availability', ['all', ...AVAILABILITIES], 'all'),
    workload: read.pick('workload', ['all', 'available', 'capacity'], 'all'),
    sort: read.pick('sort', AGENT_SORTS.map((s) => s.key), DEFAULT_AGENT_QUERY.sort),
    dir: read.pick('dir', ['asc', 'desc'], DEFAULT_AGENT_QUERY.dir),
  }
}

export const serializeAgentQuery = (query: AgentQuery) => serializeParams(query, DEFAULT_AGENT_QUERY)

export const agentFiltersActive = (q: AgentQuery) => q.q.trim() !== '' || q.department !== 'all' || q.availability !== 'all' || q.workload !== 'all'

/**
 * "Available" means an agent can take new work right now: online and below capacity.
 * "At capacity" means active tickets have reached (or exceeded) the configured capacity.
 */
export const isAvailable = (w: AgentWorkload) => w.agent.availability === 'online' && w.active < w.agent.capacity
export const isAtCapacity = (w: AgentWorkload) => w.active >= w.agent.capacity

export function filterAgents(rows: AgentWorkload[], query: AgentQuery): AgentWorkload[] {
  return rows.filter((w) => {
    if (query.department !== 'all' && w.agent.team !== query.department) return false
    if (query.availability !== 'all' && w.agent.availability !== query.availability) return false
    if (query.workload === 'available' && !isAvailable(w)) return false
    if (query.workload === 'capacity' && !isAtCapacity(w)) return false
    return matchesText(query.q, w.agent.id, w.agent.name, w.agent.email, w.agent.team)
  })
}

export function sortAgents(rows: AgentWorkload[], sort: AgentSortKey, dir: SortDir): AgentWorkload[] {
  const factor = dir === 'asc' ? 1 : -1
  const compare = (a: AgentWorkload, b: AgentWorkload): number => {
    switch (sort) {
      case 'name':
        return a.agent.name.localeCompare(b.agent.name)
      case 'active':
        return a.active - b.active
      case 'resolved':
        return a.resolved - b.resolved
      case 'workload':
        return a.utilization - b.utilization
    }
  }
  return [...rows].sort((a, b) => compare(a, b) * factor || a.agent.name.localeCompare(b.agent.name))
}
