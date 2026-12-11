import { Link } from 'react-router-dom'
import { CHANNELS, CSAT_NOTE, PRIORITIES, PRIORITY_META, STATUS_META, STATUS_ORDER } from '../../lib/constants'
import { formatDate, formatDateTime, formatHours, formatRelative } from '../../lib/format'
import type { Agent, Customer, Ticket, TicketChanges } from '../../types'
import { Avatar } from '../ui/Avatar'
import { StatusBadge } from '../ui/Badge'
import { Card } from '../ui/Card'
import { compactSelectClass } from '../ui/formStyles'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right text-slate-800">{children}</dd>
    </div>
  )
}

export function TicketPropertiesCard({ ticket, agents, onChange }: { ticket: Ticket; agents: Agent[]; onChange: (changes: TicketChanges) => void }) {
  const field = 'mt-1 w-full'
  return (
    <Card title="Properties" description="Changes save immediately">
      <div className="space-y-3.5">
        <div>
          <label htmlFor="prop-status" className="text-xs font-medium text-slate-500">Status</label>
          <select id="prop-status" className={`${compactSelectClass} ${field}`} value={ticket.status} onChange={(e) => onChange({ status: e.target.value as Ticket['status'] })}>
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>{STATUS_META[s].label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="prop-priority" className="text-xs font-medium text-slate-500">Priority</label>
          <select id="prop-priority" className={`${compactSelectClass} ${field}`} value={ticket.priority} onChange={(e) => onChange({ priority: e.target.value as Ticket['priority'] })}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{PRIORITY_META[p].label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="prop-assignee" className="text-xs font-medium text-slate-500">Assigned agent</label>
          <select id="prop-assignee" className={`${compactSelectClass} ${field}`} value={ticket.assigneeId ?? ''} onChange={(e) => onChange({ assigneeId: e.target.value || null })}>
            <option value="">Unassigned</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>{a.name} · {a.team}</option>
            ))}
          </select>
          {ticket.assigneeId && agents.some((a) => a.id === ticket.assigneeId) && (
            <Link to={`/agents/${ticket.assigneeId}`} className="mt-1 inline-block text-xs font-medium text-blue-600 hover:text-blue-700">
              View agent profile
            </Link>
          )}
        </div>
      </div>
    </Card>
  )
}

export function CustomerCard({ customer, otherTickets }: { customer?: Customer; otherTickets: Ticket[] }) {
  if (!customer) {
    return (
      <Card title="Customer">
        <p className="text-sm text-slate-500">The customer record for this ticket could not be found.</p>
      </Card>
    )
  }
  return (
    <Card title="Customer">
      <div className="flex items-center gap-3">
        <Avatar name={customer.name} size="md" />
        <div className="min-w-0">
          <Link to={`/customers/${customer.id}`} className="block truncate font-medium text-slate-900 hover:text-blue-700">{customer.name}</Link>
          <p className="truncate text-xs text-slate-500">{customer.company}</p>
        </div>
      </div>
      <dl className="mt-3 divide-y divide-slate-100">
        <Row label="Email"><span className="break-all">{customer.email}</span></Row>
        <Row label="Plan">{customer.plan}</Row>
        <Row label="Customer since">{formatDate(customer.createdAt)}</Row>
        <Row label="Other tickets">{otherTickets.length}</Row>
      </dl>
      <Link to={`/customers/${customer.id}`} className="mt-1 inline-block text-xs font-medium text-blue-600 hover:text-blue-700">
        View customer profile
      </Link>
      {otherTickets.length > 0 && (
        <ul className="mt-2 space-y-1">
          {otherTickets.slice(0, 4).map((t) => (
            <li key={t.id}>
              <Link to={`/tickets/${t.id}`} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50">
                <span className="font-mono text-xs text-slate-400">{t.id}</span>
                <span className="min-w-0 flex-1 truncate text-slate-700">{t.subject}</span>
                <StatusBadge status={t.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

export function TicketDetailsCard({ ticket }: { ticket: Ticket }) {
  const resolutionHours = ticket.resolvedAt ? (new Date(ticket.resolvedAt).getTime() - new Date(ticket.createdAt).getTime()) / 3_600_000 : null
  return (
    <Card title="Ticket details">
      <dl className="-my-2 divide-y divide-slate-100">
        <Row label="Ticket ID"><span className="font-mono text-xs">{ticket.id}</span></Row>
        <Row label="Category">{ticket.category}</Row>
        <Row label="Channel">{CHANNELS.find((c) => c.value === ticket.channel)?.label}</Row>
        <Row label="Created"><span title={formatRelative(ticket.createdAt)}>{formatDateTime(ticket.createdAt)}</span></Row>
        <Row label="Last updated"><span title={formatRelative(ticket.updatedAt)}>{formatDateTime(ticket.updatedAt)}</span></Row>
        <Row label="Resolved">{ticket.resolvedAt ? formatDateTime(ticket.resolvedAt) : '—'}</Row>
        <Row label="Resolution time">{formatHours(resolutionHours)}</Row>
        <Row label="Satisfaction"><span title={CSAT_NOTE}>{ticket.satisfaction ? `${ticket.satisfaction} / 5 (sample)` : 'Not rated'}</span></Row>
      </dl>
    </Card>
  )
}
