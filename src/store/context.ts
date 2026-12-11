import { createContext } from 'react'
import type { AppData, NewTicketInput, Ticket } from '../types'

export interface AppStore {
  data: AppData
  createTicket: (input: NewTicketInput) => Ticket
  resetDemoData: () => void
}

export const AppStoreContext = createContext<AppStore | null>(null)
