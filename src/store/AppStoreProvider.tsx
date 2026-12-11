import { useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { createSeedData } from '../data/seed'
import { ADMIN } from '../lib/constants'
import { storage } from '../services/storage'
import type { Ticket, TicketChanges, TicketFormInput } from '../types'
import { AppStoreContext, type AppStore } from './context'
import { appReducer, nextTicketId } from './reducer'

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

  const resetDemoData = useCallback(() => {
    storage.clear()
    dispatch({ type: 'data/replace', data: createSeedData() })
  }, [])

  const value = useMemo<AppStore>(
    () => ({ data, createTicket, updateTicket, deleteTicket, addMessage, resetDemoData }),
    [data, createTicket, updateTicket, deleteTicket, addMessage, resetDemoData],
  )

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
}
