import { createContext } from 'react'
import type { AppData, Ticket, TicketChanges, TicketFormInput } from '../types'

export interface AppStore {
  data: AppData
  createTicket: (input: TicketFormInput) => Ticket
  updateTicket: (id: string, changes: TicketChanges) => void
  deleteTicket: (id: string) => void
  addMessage: (ticketId: string, kind: 'reply' | 'note', body: string) => void
  resetDemoData: () => void
}

export const AppStoreContext = createContext<AppStore | null>(null)
