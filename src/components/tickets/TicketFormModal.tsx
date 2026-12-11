import { useState, type FormEvent, type ReactNode } from 'react'
import { CATEGORIES, CHANNELS, PRIORITIES, PRIORITY_META } from '../../lib/constants'
import { useAppStore } from '../../store/useAppStore'
import type { Ticket, TicketCategory, TicketChannel, TicketFormInput, TicketPriority } from '../../types'
import { Button } from '../ui/Button'
import { inputClass } from '../ui/formStyles'
import { Modal } from '../ui/Modal'

interface TicketFormModalProps {
  open: boolean
  onClose: () => void
  /** Edit this ticket; omit to create a new one */
  ticket?: Ticket
  onSaved?: (ticket: Ticket, mode: 'created' | 'updated' | 'unchanged') => void
}

const EMPTY: TicketFormInput = {
  subject: '',
  description: '',
  customerId: '',
  assigneeId: null,
  priority: 'medium',
  category: 'Technical',
  channel: 'email',
}

type Errors = Partial<Record<'subject' | 'customerId' | 'description', string>>

function validate(form: TicketFormInput): Errors {
  const errors: Errors = {}
  if (form.subject.trim().length < 5) errors.subject = 'Enter a subject of at least 5 characters.'
  if (!form.customerId) errors.customerId = 'Select the customer who raised this ticket.'
  if (form.description.trim().length < 10) errors.description = 'Describe the issue in at least 10 characters.'
  return errors
}

function Field({ label, error, htmlFor, children, optional }: { label: string; error?: string; htmlFor: string; children: ReactNode; optional?: boolean }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700">
        {label} {optional && <span className="font-normal text-slate-400">(optional)</span>}
      </label>
      {children}
      {error && <p id={`${htmlFor}-error`} className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

/** The dialog body mounts only while open, so each opening starts from fresh values. */
export function TicketFormModal(props: TicketFormModalProps) {
  return props.open ? <TicketFormDialog {...props} /> : null
}

function toFormInput(ticket: Ticket): TicketFormInput {
  const { subject, description, customerId, assigneeId, priority, category, channel } = ticket
  return { subject, description, customerId, assigneeId, priority, category, channel }
}

function TicketFormDialog({ onClose, ticket, onSaved }: TicketFormModalProps) {
  const { data, createTicket, updateTicket } = useAppStore()
  const [form, setForm] = useState<TicketFormInput>(() => (ticket ? toFormInput(ticket) : EMPTY))
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)

  const update = <K extends keyof TicketFormInput>(key: K, value: TicketFormInput[K]) => {
    const next = { ...form, [key]: value }
    setForm(next)
    if (submitted) setErrors(validate(next))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) return
    const clean: TicketFormInput = { ...form, subject: form.subject.trim(), description: form.description.trim() }

    if (ticket) {
      const original = toFormInput(ticket)
      const changes = Object.fromEntries((Object.keys(clean) as (keyof TicketFormInput)[]).filter((k) => clean[k] !== original[k]).map((k) => [k, clean[k]]))
      const changed = Object.keys(changes).length > 0
      if (changed) updateTicket(ticket.id, changes)
      onSaved?.(ticket, changed ? 'updated' : 'unchanged')
    } else {
      onSaved?.(createTicket(clean), 'created')
    }
    onClose()
  }

  const customers = [...data.customers].sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Modal
      open
      onClose={onClose}
      title={ticket ? `Edit ${ticket.id}` : 'Create ticket'}
      description={
        ticket ? 'Update the ticket details. Status is changed from the ticket page.' : "Log a new support request. It is saved to this browser's demo data."
      }
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="ticket-form">
            {ticket ? 'Save changes' : 'Create ticket'}
          </Button>
        </>
      }
    >
      <form id="ticket-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field label="Subject" htmlFor="ticket-subject" error={errors.subject}>
          <input
            id="ticket-subject"
            className={inputClass}
            value={form.subject}
            maxLength={120}
            onChange={(e) => update('subject', e.target.value)}
            placeholder="e.g. Unable to download invoice PDF"
            aria-invalid={!!errors.subject}
            aria-describedby={errors.subject ? 'ticket-subject-error' : undefined}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer" htmlFor="ticket-customer" error={errors.customerId}>
            <select
              id="ticket-customer"
              className={inputClass}
              value={form.customerId}
              onChange={(e) => update('customerId', e.target.value)}
              aria-invalid={!!errors.customerId}
              aria-describedby={errors.customerId ? 'ticket-customer-error' : undefined}
            >
              <option value="">Select customer…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.company}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Assignee" htmlFor="ticket-assignee" optional>
            <select id="ticket-assignee" className={inputClass} value={form.assigneeId ?? ''} onChange={(e) => update('assigneeId', e.target.value || null)}>
              <option value="">Unassigned</option>
              {data.agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {a.team}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Priority" htmlFor="ticket-priority">
            <select id="ticket-priority" className={inputClass} value={form.priority} onChange={(e) => update('priority', e.target.value as TicketPriority)}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_META[p].label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Category" htmlFor="ticket-category">
            <select id="ticket-category" className={inputClass} value={form.category} onChange={(e) => update('category', e.target.value as TicketCategory)}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Channel" htmlFor="ticket-channel">
            <select id="ticket-channel" className={inputClass} value={form.channel} onChange={(e) => update('channel', e.target.value as TicketChannel)}>
              {CHANNELS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Description" htmlFor="ticket-description" error={errors.description}>
          <textarea
            id="ticket-description"
            rows={4}
            className={`${inputClass} resize-y`}
            value={form.description}
            maxLength={2000}
            onChange={(e) => update('description', e.target.value)}
            placeholder="What is the customer experiencing? Include steps, error messages or account details."
            aria-invalid={!!errors.description}
            aria-describedby={errors.description ? 'ticket-description-error' : undefined}
          />
        </Field>
      </form>
    </Modal>
  )
}
