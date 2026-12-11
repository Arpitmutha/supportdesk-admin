export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed'
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'
export type TicketCategory = 'Technical' | 'Billing' | 'Account' | 'Feature Request' | 'General'
export type TicketChannel = 'email' | 'chat' | 'phone' | 'portal'

export interface Ticket {
  id: string
  subject: string
  /** The customer's original request — shown as the first entry of the conversation */
  description: string
  customerId: string
  assigneeId: string | null
  status: TicketStatus
  priority: TicketPriority
  category: TicketCategory
  channel: TicketChannel
  /** ISO timestamps */
  createdAt: string
  updatedAt: string
  resolvedAt: string | null
  /** Customer satisfaction rating (1–5) left after resolution */
  satisfaction: number | null
}

export type CustomerPlan = 'Starter' | 'Growth' | 'Enterprise'

export interface Customer {
  id: string
  name: string
  email: string
  phone: string | null
  jobTitle: string | null
  company: string
  location: string | null
  plan: CustomerPlan
  /** Registration date (ISO) */
  createdAt: string
}

/** Editable customer fields */
export type CustomerInput = Omit<Customer, 'id' | 'createdAt'>

export type AgentAvailability = 'online' | 'away' | 'offline'

export interface Agent {
  id: string
  name: string
  email: string
  /** Department (stored as `team` for compatibility with earlier saved data) */
  team: string
  availability: AgentAvailability
  /** Maximum number of active tickets the agent should carry */
  capacity: number
}

/** Editable agent fields */
export type AgentInput = Omit<Agent, 'id'>

/**
 * reply    — support reply to the customer (local demo record, never sent)
 * customer — follow-up message from the customer (fictional sample data)
 * note     — internal note, visible to the support team only
 */
export type MessageKind = 'reply' | 'customer' | 'note'

export interface TicketMessage {
  id: string
  ticketId: string
  kind: MessageKind
  author: string
  body: string
  createdAt: string
}

export type ActivityType =
  | 'ticket_created'
  | 'ticket_assigned'
  | 'status_changed'
  | 'priority_changed'
  | 'ticket_updated'
  | 'ticket_resolved'
  | 'ticket_reopened'
  | 'ticket_closed'
  | 'reply_added'
  | 'note_added'
  | 'ticket_deleted'

export interface Activity {
  id: string
  type: ActivityType
  ticketId: string
  actor: string
  message: string
  createdAt: string
}

export interface AppData {
  tickets: Ticket[]
  customers: Customer[]
  agents: Agent[]
  activities: Activity[]
  messages: TicketMessage[]
  /** Department names agents can belong to (Agent.team holds one of these) */
  departments: string[]
}

/** Fields an admin can set when creating or editing a ticket */
export interface TicketFormInput {
  subject: string
  description: string
  customerId: string
  assigneeId: string | null
  priority: TicketPriority
  category: TicketCategory
  channel: TicketChannel
}

/** Same shape as the form input; named for create call sites */
export type NewTicketInput = TicketFormInput

/** Any subset of editable ticket fields, including workflow fields */
export type TicketChanges = Partial<TicketFormInput & { status: TicketStatus }>
