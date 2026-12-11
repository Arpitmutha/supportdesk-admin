export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed'
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'
export type TicketCategory = 'Technical' | 'Billing' | 'Account' | 'Feature Request' | 'General'
export type TicketChannel = 'email' | 'chat' | 'phone' | 'portal'

export interface Ticket {
  id: string
  subject: string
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
  company: string
  plan: CustomerPlan
  createdAt: string
}

export type AgentAvailability = 'online' | 'away' | 'offline'

export interface Agent {
  id: string
  name: string
  email: string
  team: string
  availability: AgentAvailability
  /** Maximum number of active tickets the agent should carry */
  capacity: number
}

export type ActivityType =
  | 'ticket_created'
  | 'ticket_assigned'
  | 'status_changed'
  | 'ticket_resolved'
  | 'ticket_closed'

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
}

export interface NewTicketInput {
  subject: string
  description: string
  customerId: string
  assigneeId: string | null
  priority: TicketPriority
  category: TicketCategory
  channel: TicketChannel
}
