import { createContext } from 'react'
import type { Agent, AgentInput, AppData, Customer, CustomerInput, Ticket, TicketChanges, TicketFormInput } from '../types'

export interface AppStore {
  data: AppData
  createTicket: (input: TicketFormInput) => Ticket
  updateTicket: (id: string, changes: TicketChanges) => void
  deleteTicket: (id: string) => void
  /** Assign (or, with null, unassign) several tickets in one change */
  assignTickets: (ids: string[], assigneeId: string | null) => void
  addMessage: (ticketId: string, kind: 'reply' | 'note', body: string) => void
  createCustomer: (input: CustomerInput) => Customer
  updateCustomer: (id: string, input: CustomerInput) => void
  /** Returns false (and changes nothing) while tickets reference the customer */
  deleteCustomer: (id: string) => boolean
  createAgent: (input: AgentInput) => Agent
  updateAgent: (id: string, changes: Partial<AgentInput>) => void
  /** Returns false (and changes nothing) while tickets reference the agent */
  deleteAgent: (id: string) => boolean
  /** Department names are validated by the caller (see departmentError) */
  addDepartment: (name: string) => void
  /** Renames the department and moves its agents with it */
  renameDepartment: (from: string, to: string) => void
  /** Returns false (and changes nothing) while agents belong to the department */
  deleteDepartment: (name: string) => boolean
  /** Replaces all support data with an already-validated backup */
  replaceData: (data: AppData) => void
  resetDemoData: () => void
}

export const AppStoreContext = createContext<AppStore | null>(null)
