import { useMemo } from 'react'
import { useAppStore } from './useAppStore'

/** Memoized id → record maps, shared by every view that joins tickets to people. */
export function useLookups() {
  const { data } = useAppStore()
  const customerById = useMemo(() => new Map(data.customers.map((c) => [c.id, c])), [data.customers])
  const agentById = useMemo(() => new Map(data.agents.map((a) => [a.id, a])), [data.agents])
  const ticketIds = useMemo(() => new Set(data.tickets.map((t) => t.id)), [data.tickets])
  return { customerById, agentById, ticketIds }
}
