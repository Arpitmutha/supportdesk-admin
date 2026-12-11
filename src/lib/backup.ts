import { normalizePreferences, type Preferences } from '../store/preferences'
import type { ActivityType, AppData } from '../types'
import { APP_VERSION, AVAILABILITIES, CAPACITY_RANGE, CATEGORIES, CHANNELS, PLANS, PRIORITIES, STATUS_ORDER } from './constants'
import { EMAIL_PATTERN, normalizeEmail } from './validation'

/**
 * JSON backup of everything this demo stores: the support data and the local preferences.
 * Imports are validated in full before anything is replaced.
 */
export const BACKUP_FORMAT = 1
export const BACKUP_MAX_BYTES = 5 * 1024 * 1024

export interface Backup {
  app: 'SupportDesk'
  format: number
  version: string
  exportedAt: string
  data: AppData
  settings: Preferences
}

export function createBackup(data: AppData, settings: Preferences, now = new Date()): Backup {
  return { app: 'SupportDesk', format: BACKUP_FORMAT, version: APP_VERSION, exportedAt: now.toISOString(), data, settings }
}

export function downloadJson(filename: string, value: unknown): void {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export type BackupResult =
  | { ok: true; data: AppData; settings: Preferences | null; exportedAt: string | null; counts: Record<'tickets' | 'customers' | 'agents' | 'departments' | 'messages' | 'activities', number> }
  | { ok: false; errors: string[] }

const ACTIVITY_TYPES: ActivityType[] = [
  'ticket_created', 'ticket_assigned', 'status_changed', 'priority_changed', 'ticket_updated', 'ticket_resolved',
  'ticket_reopened', 'ticket_closed', 'reply_added', 'note_added', 'ticket_deleted',
]
const MAX_ERRORS = 8

type Rec = Record<string, unknown>
const isObj = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isText = (v: unknown) => isStr(v) && v.trim().length > 0
const isDate = (v: unknown) => isStr(v) && !Number.isNaN(Date.parse(v))
const isOptStr = (v: unknown) => v === null || v === undefined || isStr(v)

/** Parses and checks a backup file: shape, field types, allowed values, unique IDs and every reference. */
export function parseBackup(text: string): BackupResult {
  const errors: string[] = []
  const fail = (msg: string) => {
    if (errors.length < MAX_ERRORS) errors.push(msg)
  }

  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['The file is not valid JSON.'] }
  }
  if (!isObj(json) || json.app !== 'SupportDesk' || !isObj(json.data)) {
    return { ok: false, errors: ['This is not a SupportDesk backup (expected an object with "app": "SupportDesk" and a "data" section).'] }
  }
  if (json.format !== BACKUP_FORMAT) return { ok: false, errors: [`Unsupported backup format ${String(json.format)}; this version reads format ${BACKUP_FORMAT}.`] }

  const d = json.data
  for (const key of ['tickets', 'customers', 'agents', 'activities', 'messages', 'departments']) {
    if (!Array.isArray(d[key])) fail(`"data.${key}" must be a list.`)
  }
  if (errors.length) return { ok: false, errors }

  const list = (key: string) => d[key] as unknown[]
  const uniqueIds = (key: string, label: string) => {
    const seen = new Set<string>()
    list(key).forEach((r, i) => {
      if (!isObj(r) || !isText(r.id)) return fail(`${label} #${i + 1} has no ID.`)
      if (seen.has(r.id as string)) fail(`${label} ID ${r.id} appears more than once.`)
      seen.add(r.id as string)
    })
    return seen
  }

  // Departments
  const departments = list('departments')
  const deptKeys = new Set<string>()
  departments.forEach((name, i) => {
    if (!isText(name) || (name as string) !== (name as string).trim()) return fail(`Department #${i + 1} must be a non-empty name without surrounding spaces.`)
    const key = (name as string).toLowerCase()
    if (deptKeys.has(key)) fail(`Department “${name}” appears more than once.`)
    deptKeys.add(key)
  })
  const deptNames = new Set(departments.filter(isStr))

  // Customers
  const customerIds = uniqueIds('customers', 'Customer')
  const emails = new Map<string, string>()
  list('customers').forEach((c, i) => {
    if (!isObj(c)) return fail(`Customer #${i + 1} is not an object.`)
    const id = String(c.id ?? `#${i + 1}`)
    if (!isText(c.name) || !isText(c.company)) fail(`Customer ${id} needs a name and a company.`)
    if (!isStr(c.email) || !EMAIL_PATTERN.test(normalizeEmail(c.email))) return fail(`Customer ${id} has an invalid email address.`)
    const email = normalizeEmail(c.email)
    if (emails.has(email)) fail(`Customers ${emails.get(email)} and ${id} share the email ${email}.`)
    emails.set(email, id)
    if (!PLANS.includes(c.plan as never)) fail(`Customer ${id} has an unknown plan “${String(c.plan)}”.`)
    if (!isDate(c.createdAt)) fail(`Customer ${id} has an invalid registration date.`)
    if (!isOptStr(c.phone) || !isOptStr(c.jobTitle) || !isOptStr(c.location)) fail(`Customer ${id} has invalid optional fields.`)
  })

  // Agents
  const agentIds = uniqueIds('agents', 'Agent')
  list('agents').forEach((a, i) => {
    if (!isObj(a)) return fail(`Agent #${i + 1} is not an object.`)
    const id = String(a.id ?? `#${i + 1}`)
    if (!isText(a.name) || !isStr(a.email) || !EMAIL_PATTERN.test(normalizeEmail(a.email))) fail(`Agent ${id} needs a name and a valid email.`)
    if (!isStr(a.team) || !deptNames.has(a.team)) fail(`Agent ${id} belongs to department “${String(a.team)}”, which is not in the department list.`)
    if (!AVAILABILITIES.includes(a.availability as never)) fail(`Agent ${id} has an unknown availability “${String(a.availability)}”.`)
    const cap = a.capacity
    if (typeof cap !== 'number' || !Number.isInteger(cap) || cap < CAPACITY_RANGE.min || cap > CAPACITY_RANGE.max) {
      fail(`Agent ${id} capacity must be a whole number from ${CAPACITY_RANGE.min} to ${CAPACITY_RANGE.max}.`)
    }
  })

  // Tickets
  const ticketIds = uniqueIds('tickets', 'Ticket')
  const channels = CHANNELS.map((c) => c.value)
  list('tickets').forEach((t, i) => {
    if (!isObj(t)) return fail(`Ticket #${i + 1} is not an object.`)
    const id = String(t.id ?? `#${i + 1}`)
    if (!isText(t.subject) || !isStr(t.description)) fail(`Ticket ${id} needs a subject and a description.`)
    if (!isStr(t.customerId) || !customerIds.has(t.customerId)) fail(`Ticket ${id} refers to customer ${String(t.customerId)}, which is not in the backup.`)
    if (t.assigneeId !== null && (!isStr(t.assigneeId) || !agentIds.has(t.assigneeId))) fail(`Ticket ${id} is assigned to agent ${String(t.assigneeId)}, which is not in the backup.`)
    if (!STATUS_ORDER.includes(t.status as never)) fail(`Ticket ${id} has an unknown status “${String(t.status)}”.`)
    if (!PRIORITIES.includes(t.priority as never)) fail(`Ticket ${id} has an unknown priority “${String(t.priority)}”.`)
    if (!CATEGORIES.includes(t.category as never)) fail(`Ticket ${id} has an unknown category “${String(t.category)}”.`)
    if (!channels.includes(t.channel as never)) fail(`Ticket ${id} has an unknown channel “${String(t.channel)}”.`)
    if (!isDate(t.createdAt) || !isDate(t.updatedAt)) fail(`Ticket ${id} has invalid timestamps.`)
    const done = t.status === 'resolved' || t.status === 'closed'
    if (done && !isDate(t.resolvedAt)) fail(`Ticket ${id} is ${String(t.status)} but has no valid resolution time.`)
    if (!done && t.resolvedAt !== null) fail(`Ticket ${id} is still active but has a resolution time.`)
    if (done && isDate(t.resolvedAt) && isDate(t.createdAt) && Date.parse(t.resolvedAt as string) < Date.parse(t.createdAt as string)) {
      fail(`Ticket ${id} was resolved before it was created.`)
    }
    const s = t.satisfaction
    if (s !== null && (typeof s !== 'number' || !Number.isInteger(s) || s < 1 || s > 5)) fail(`Ticket ${id} satisfaction must be empty or 1–5.`)
  })

  // Messages belong to existing tickets (deleting a ticket removes its messages).
  uniqueIds('messages', 'Message')
  list('messages').forEach((m, i) => {
    if (!isObj(m)) return fail(`Message #${i + 1} is not an object.`)
    if (!isStr(m.ticketId) || !ticketIds.has(m.ticketId)) fail(`Message ${String(m.id)} refers to ticket ${String(m.ticketId)}, which is not in the backup.`)
    if (!['reply', 'customer', 'note'].includes(m.kind as string)) fail(`Message ${String(m.id)} has an unknown kind.`)
    if (!isStr(m.author) || !isStr(m.body) || !isDate(m.createdAt)) fail(`Message ${String(m.id)} is missing its author, text or date.`)
  })

  // Activities may mention deleted tickets (the deletion itself is kept as an audit entry).
  uniqueIds('activities', 'Activity')
  list('activities').forEach((a, i) => {
    if (!isObj(a)) return fail(`Activity #${i + 1} is not an object.`)
    if (!ACTIVITY_TYPES.includes(a.type as ActivityType)) fail(`Activity ${String(a.id)} has an unknown type.`)
    if (!isText(a.ticketId) || !isStr(a.actor) || !isStr(a.message) || !isDate(a.createdAt)) fail(`Activity ${String(a.id)} is incomplete.`)
  })

  if (errors.length) return { ok: false, errors }

  const data: AppData = {
    tickets: list('tickets') as AppData['tickets'],
    customers: (list('customers') as AppData['customers']).map((c) => ({ ...c, phone: c.phone ?? null, jobTitle: c.jobTitle ?? null, location: c.location ?? null })),
    agents: list('agents') as AppData['agents'],
    activities: list('activities') as AppData['activities'],
    messages: list('messages') as AppData['messages'],
    departments: departments as string[],
  }
  return {
    ok: true,
    data,
    settings: isObj(json.settings) ? normalizePreferences(json.settings) : null,
    exportedAt: isDate(json.exportedAt) ? (json.exportedAt as string) : null,
    counts: {
      tickets: data.tickets.length,
      customers: data.customers.length,
      agents: data.agents.length,
      departments: data.departments.length,
      messages: data.messages.length,
      activities: data.activities.length,
    },
  }
}
