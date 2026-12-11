import { useState, type FormEvent } from 'react'
import { CATEGORIES, CHANNELS, PRIORITIES, PRIORITY_META } from '../../lib/constants'
import { useAppStore } from '../../store/useAppStore'
import type { NewTicketInput, Ticket, TicketCategory, TicketChannel, TicketPriority } from '../../types'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'

interface CreateTicketModalProps {
  open: boolean
  onClose: () => void
  onCreated?: (ticket: Ticket) => void
}

const EMPTY: NewTicketInput = {
  subject: '',
  description: '',
  customerId: '',
  assigneeId: null,
  priority: 'medium',
  category: 'Technical',
  channel: 'email',
}

type Errors = Partial<Record<'subject' | 'customerId' | 'description', string>>

function validate(form: NewTicketInput): Errors {
  const errors: Errors = {}
  if (form.subject.trim().length < 5) errors.subject = 'Enter a subject of at least 5 characters.'
  if (!form.customerId) errors.customerId = 'Select the customer who raised this ticket.'
  if (form.description.trim().length < 10) errors.description = 'Describe the issue in at least 10 characters.'
  return errors
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-3 focus:ring-blue-100 aria-[invalid=true]:border-red-300'

function Field({ label, error, htmlFor, children, optional }: { label: string; error?: string; htmlFor: string; children: React.ReactNode; optional?: boolean }) {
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

export function CreateTicketModal({ open, onClose, onCreated }: CreateTicketModalProps) {
  const { data, createTicket } = useAppStore()
  const [form, setForm] = useState<NewTicketInput>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [submitted, setSubmitted] = useState(false)

  const update = <K extends keyof NewTicketInput>(key: K, value: NewTicketInput[K]) => {
    const next = { ...form, [key]: value }
    setForm(next)
    if (submitted) setErrors(validate(next))
  }

  const handleClose = () => {
    setForm(EMPTY)
    setErrors({})
    setSubmitted(false)
    onClose()
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) return
    const ticket = createTicket({ ...form, subject: form.subject.trim(), description: form.description.trim() })
    onCreated?.(ticket)
    handleClose()
  }

  const customers = [...data.customers].sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create ticket"
      description="Log a new support request. It is saved to this browser's demo data."
      footer={
        <>
          <Button onClick={handleClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="create-ticket-form">Create ticket</Button>
        </>
      }
    >
      <form id="create-ticket-form" onSubmit={handleSubmit} noValidate className="space-y-4">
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
                <option key={c.id} value={c.id}>{c.name} — {c.company}</option>
              ))}
            </select>
          </Field>
          <Field label="Assignee" htmlFor="ticket-assignee" optional>
            <select id="ticket-assignee" className={inputClass} value={form.assigneeId ?? ''} onChange={(e) => update('assigneeId', e.target.value || null)}>
              <option value="">Unassigned</option>
              {data.agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name} · {a.team}</option>
              ))}
            </select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Priority" htmlFor="ticket-priority">
            <select id="ticket-priority" className={inputClass} value={form.priority} onChange={(e) => update('priority', e.target.value as TicketPriority)}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{PRIORITY_META[p].label}</option>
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
                <option key={c.value} value={c.value}>{c.label}</option>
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
