import type { Activity, AppData, NewTicketInput, Ticket } from '../types'

export type AppAction =
  | { type: 'ticket/create'; input: NewTicketInput; now: string }
  | { type: 'data/replace'; data: AppData }

function nextTicketId(tickets: Ticket[]): string {
  const max = tickets.reduce((m, t) => Math.max(m, Number(t.id.replace(/\D/g, '')) || 0), 1000)
  return `TKT-${max + 1}`
}

function nextActivityId(activities: Activity[]): string {
  const max = activities.reduce((m, a) => Math.max(m, Number(a.id.replace(/\D/g, '')) || 0), 0)
  return `ACT-${String(max + 1).padStart(4, '0')}`
}

export function appReducer(state: AppData, action: AppAction): AppData {
  switch (action.type) {
    case 'ticket/create': {
      const { input, now } = action
      const ticket: Ticket = {
        id: nextTicketId(state.tickets),
        ...input,
        status: 'open',
        createdAt: now,
        updatedAt: now,
        resolvedAt: null,
        satisfaction: null,
      }
      const agent = state.agents.find((a) => a.id === input.assigneeId)
      const newActivities: Activity[] = []
      const created: Activity = {
        id: nextActivityId(state.activities),
        type: 'ticket_created',
        ticketId: ticket.id,
        actor: 'Demo Admin',
        message: `created ${ticket.id} via ${ticket.channel}`,
        createdAt: now,
      }
      newActivities.push(created)
      if (agent) {
        newActivities.unshift({
          id: nextActivityId([...state.activities, created]),
          type: 'ticket_assigned',
          ticketId: ticket.id,
          actor: 'Demo Admin',
          message: `assigned ${ticket.id} to ${agent.name}`,
          createdAt: now,
        })
      }
      return {
        ...state,
        tickets: [ticket, ...state.tickets],
        activities: [...newActivities, ...state.activities],
      }
    }
    case 'data/replace':
      return action.data
    default:
      return state
  }
}
