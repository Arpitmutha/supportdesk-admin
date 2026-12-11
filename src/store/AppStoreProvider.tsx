import { useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { createSeedData } from '../data/seed'
import { ADMIN } from '../lib/constants'
import { storage } from '../services/storage'
import type { Agent, AgentInput, Customer, CustomerInput, Ticket, TicketChanges, TicketFormInput } from '../types'
import { AppStoreContext, type AppStore } from './context'
import { appReducer, nextAgentId, nextCustomerId, nextTicketId, ticketsForAgent, ticketsForCustomer } from './reducer'

function loadInitialData() {
  const stored = storage.load()
  if (stored) return stored
  const seeded = createSeedData()
  storage.save(seeded)
  return seeded
}

const now = () => new Date().toISOString()

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(appReducer, undefined, loadInitialData)

  // Persist every change.
  useEffect(() => {
    storage.save(data)
  }, [data])

  const createTicket = useCallback(
    (input: TicketFormInput): Ticket => {
      const id = nextTicketId(data.tickets)
      const action = { type: 'ticket/create' as const, id, input, actor: ADMIN.name, now: now() }
      dispatch(action)
      // Same pure reducer, so the returned ticket matches what the store holds.
      return appReducer(data, action).tickets[0]
    },
    [data],
  )

  const updateTicket = useCallback((id: string, changes: TicketChanges) => {
    dispatch({ type: 'ticket/update', id, changes, actor: ADMIN.name, now: now() })
  }, [])

  const deleteTicket = useCallback((id: string) => {
    dispatch({ type: 'ticket/delete', id, actor: ADMIN.name, now: now() })
  }, [])

  const addMessage = useCallback((ticketId: string, kind: 'reply' | 'note', body: string) => {
    dispatch({ type: 'message/add', ticketId, kind, body, actor: ADMIN.name, now: now() })
  }, [])

  const assignTickets = useCallback((ids: string[], assigneeId: string | null) => {
    dispatch({ type: 'tickets/assign', ids, assigneeId, actor: ADMIN.name, now: now() })
  }, [])

  const createCustomer = useCallback(
    (input: CustomerInput): Customer => {
      const customer: Customer = { id: nextCustomerId(data.customers), ...input, createdAt: now() }
      dispatch({ type: 'customer/create', id: customer.id, input, now: customer.createdAt })
      return customer
    },
    [data.customers],
  )

  const updateCustomer = useCallback((id: string, input: CustomerInput) => {
    dispatch({ type: 'customer/update', id, input })
  }, [])

  const deleteCustomer = useCallback(
    (id: string) => {
      if (ticketsForCustomer(data, id).length) return false
      dispatch({ type: 'customer/delete', id })
      return true
    },
    [data],
  )

  const createAgent = useCallback(
    (input: AgentInput): Agent => {
      const agent: Agent = { id: nextAgentId(data.agents), ...input }
      dispatch({ type: 'agent/create', id: agent.id, input })
      return agent
    },
    [data.agents],
  )

  const updateAgent = useCallback((id: string, changes: Partial<AgentInput>) => {
    dispatch({ type: 'agent/update', id, changes })
  }, [])

  const deleteAgent = useCallback(
    (id: string) => {
      if (ticketsForAgent(data, id).length) return false
      dispatch({ type: 'agent/delete', id })
      return true
    },
    [data],
  )

  const resetDemoData = useCallback(() => {
    storage.clear()
    dispatch({ type: 'data/replace', data: createSeedData() })
  }, [])

  const value = useMemo<AppStore>(
    () => ({
      data,
      createTicket,
      updateTicket,
      deleteTicket,
      assignTickets,
      addMessage,
      createCustomer,
      updateCustomer,
      deleteCustomer,
      createAgent,
      updateAgent,
      deleteAgent,
      resetDemoData,
    }),
    [data, createTicket, updateTicket, deleteTicket, assignTickets, addMessage, createCustomer, updateCustomer, deleteCustomer, createAgent, updateAgent, deleteAgent, resetDemoData],
  )

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
}
