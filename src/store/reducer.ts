import { PRIORITY_META, STATUS_META } from '../lib/constants'
import type { Activity, AppData, Ticket, TicketChanges, TicketFormInput, TicketMessage } from '../types'

export type AppAction =
  | { type: 'ticket/create'; id: string; input: TicketFormInput; actor: string; now: string }
  | { type: 'ticket/update'; id: string; changes: TicketChanges; actor: string; now: string }
  | { type: 'ticket/delete'; id: string; actor: string; now: string }
  | { type: 'message/add'; ticketId: string; kind: 'reply' | 'note'; body: string; actor: string; now: string }
  | { type: 'data/replace'; data: AppData }

type NewActivity = Omit<Activity, 'id' | 'actor' | 'createdAt' | 'ticketId'>

function maxNumericId(items: { id: string }[], floor = 0): number {
  return items.reduce((m, item) => Math.max(m, Number(item.id.replace(/\D/g, '')) || 0), floor)
}

export function nextTicketId(tickets: Ticket[]): string {
  return `TKT-${maxNumericId(tickets, 1000) + 1}`
}

/** Prepends activities for one ticket, newest first, with sequential ids. */
function withActivities(state: AppData, ticketId: string, actor: string, now: string, entries: NewActivity[]): Activity[] {
  let seq = maxNumericId(state.activities)
  const created = entries.map((e) => ({ ...e, id: `ACT-${String(++seq).padStart(4, '0')}`, ticketId, actor, createdAt: now }))
  return [...created.reverse(), ...state.activities]
}

const FIELD_LABELS: Record<'subject' | 'description' | 'customerId' | 'category' | 'channel', string> = {
  subject: 'subject',
  description: 'description',
  customerId: 'customer',
  category: 'category',
  channel: 'channel',
}

function applyChanges(state: AppData, ticket: Ticket, changes: TicketChanges, now: string): { next: Ticket; entries: NewActivity[] } {
  const next: Ticket = { ...ticket }
  const entries: NewActivity[] = []
  const id = ticket.id
  const agentName = (agentId: string | null) => state.agents.find((a) => a.id === agentId)?.name ?? 'Unknown agent'

  // Content fields → a single "edited" entry
  const contentKeys = Object.keys(FIELD_LABELS) as (keyof typeof FIELD_LABELS)[]
  const edited = contentKeys.filter((k) => changes[k] !== undefined && changes[k] !== ticket[k])
  if (edited.length) {
    for (const k of edited) (next[k] as string) = changes[k] as string
    const labels = edited.map((k) => FIELD_LABELS[k])
    const list = labels.length > 1 ? `${labels.slice(0, -1).join(', ')} and ${labels.at(-1)}` : labels[0]
    entries.push({ type: 'ticket_updated', message: `edited the ${list} of ${id}` })
  }

  if (changes.priority && changes.priority !== ticket.priority) {
    next.priority = changes.priority
    entries.push({
      type: 'priority_changed',
      message: `changed priority of ${id} from ${PRIORITY_META[ticket.priority].label} to ${PRIORITY_META[changes.priority].label}`,
    })
  }

  if (changes.assigneeId !== undefined && changes.assigneeId !== ticket.assigneeId) {
    next.assigneeId = changes.assigneeId
    const message = !changes.assigneeId
      ? `unassigned ${id} from ${agentName(ticket.assigneeId)}`
      : ticket.assigneeId
        ? `reassigned ${id} from ${agentName(ticket.assigneeId)} to ${agentName(changes.assigneeId)}`
        : `assigned ${id} to ${agentName(changes.assigneeId)}`
    entries.push({ type: 'ticket_assigned', message })
  }

  if (changes.status && changes.status !== ticket.status) {
    const from = ticket.status
    const to = changes.status
    next.status = to
    const wasDone = from === 'resolved' || from === 'closed'
    if (to === 'resolved') {
      // Moving closed → resolved keeps the original resolution time.
      next.resolvedAt = from === 'closed' && ticket.resolvedAt ? ticket.resolvedAt : now
      entries.push({ type: 'ticket_resolved', message: `resolved ${id}` })
    } else if (to === 'closed') {
      next.resolvedAt = ticket.resolvedAt ?? now
      entries.push({ type: 'ticket_closed', message: `closed ${id}` })
    } else if (wasDone) {
      // Reopening clears the resolution and the rating that belonged to it.
      next.resolvedAt = null
      next.satisfaction = null
      entries.push({ type: 'ticket_reopened', message: `reopened ${id}${to === 'in_progress' ? ' as In Progress' : ''}` })
    } else {
      entries.push({ type: 'status_changed', message: `moved ${id} from ${STATUS_META[from].label} to ${STATUS_META[to].label}` })
    }
  }

  if (entries.length) next.updatedAt = now
  return { next, entries }
}

export function appReducer(state: AppData, action: AppAction): AppData {
  switch (action.type) {
    case 'ticket/create': {
      const { id, input, actor, now } = action
      const ticket: Ticket = { id, ...input, status: 'open', createdAt: now, updatedAt: now, resolvedAt: null, satisfaction: null }
      const entries: NewActivity[] = [{ type: 'ticket_created', message: `created ${id} via ${input.channel}` }]
      const agent = state.agents.find((a) => a.id === input.assigneeId)
      if (agent) entries.push({ type: 'ticket_assigned', message: `assigned ${id} to ${agent.name}` })
      return { ...state, tickets: [ticket, ...state.tickets], activities: withActivities(state, id, actor, now, entries) }
    }

    case 'ticket/update': {
      const ticket = state.tickets.find((t) => t.id === action.id)
      if (!ticket) return state
      const { next, entries } = applyChanges(state, ticket, action.changes, action.now)
      if (!entries.length) return state
      return {
        ...state,
        tickets: state.tickets.map((t) => (t.id === ticket.id ? next : t)),
        activities: withActivities(state, ticket.id, action.actor, action.now, entries),
      }
    }

    case 'ticket/delete': {
      const ticket = state.tickets.find((t) => t.id === action.id)
      if (!ticket) return state
      const remaining: AppData = {
        ...state,
        tickets: state.tickets.filter((t) => t.id !== ticket.id),
        messages: state.messages.filter((m) => m.ticketId !== ticket.id),
        activities: state.activities.filter((a) => a.ticketId !== ticket.id),
      }
      // Keep a single audit entry so the deletion shows in Recent activity.
      return {
        ...remaining,
        activities: withActivities(remaining, ticket.id, action.actor, action.now, [
          { type: 'ticket_deleted', message: `deleted ${ticket.id} “${ticket.subject}”` },
        ]),
      }
    }

    case 'message/add': {
      const ticket = state.tickets.find((t) => t.id === action.ticketId)
      if (!ticket) return state
      const message: TicketMessage = {
        id: `MSG-${String(maxNumericId(state.messages) + 1).padStart(4, '0')}`,
        ticketId: ticket.id,
        kind: action.kind,
        author: action.actor,
        body: action.body,
        createdAt: action.now,
      }
      const entry: NewActivity =
        action.kind === 'reply'
          ? { type: 'reply_added', message: `replied on ${ticket.id}` }
          : { type: 'note_added', message: `added an internal note to ${ticket.id}` }
      return {
        ...state,
        tickets: state.tickets.map((t) => (t.id === ticket.id ? { ...t, updatedAt: action.now } : t)),
        messages: [...state.messages, message],
        activities: withActivities(state, ticket.id, action.actor, action.now, [entry]),
      }
    }

    case 'data/replace':
      return action.data

    default:
      return state
  }
}
