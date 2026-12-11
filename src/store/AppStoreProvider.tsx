import { useCallback, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { createSeedData } from '../data/seed'
import { storage } from '../services/storage'
import type { NewTicketInput } from '../types'
import { AppStoreContext, type AppStore } from './context'
import { appReducer } from './reducer'

function loadInitialData() {
  const stored = storage.load()
  if (stored) return stored
  const seeded = createSeedData()
  storage.save(seeded)
  return seeded
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(appReducer, undefined, loadInitialData)

  // Persist every change.
  useEffect(() => {
    storage.save(data)
  }, [data])

  const createTicket = useCallback(
    (input: NewTicketInput) => {
      const now = new Date().toISOString()
      // Mirror the reducer's id rule so the caller can report the new id.
      const action = { type: 'ticket/create' as const, input, now }
      const next = appReducer(data, action)
      dispatch({ type: 'data/replace', data: next })
      return next.tickets[0]
    },
    [data],
  )

  const resetDemoData = useCallback(() => {
    storage.clear()
    dispatch({ type: 'data/replace', data: createSeedData() })
  }, [])

  const value = useMemo<AppStore>(() => ({ data, createTicket, resetDemoData }), [data, createTicket, resetDemoData])

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
}
