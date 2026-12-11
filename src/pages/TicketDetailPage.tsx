import { CircleCheck, FileQuestion, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ActivityFeed } from '../components/activity/ActivityFeed'
import { useLayout } from '../components/layout/layoutContext'
import { PageHeader } from '../components/layout/PageHeader'
import { MessageComposer } from '../components/tickets/MessageComposer'
import { TicketConversation } from '../components/tickets/TicketConversation'
import { TicketFormModal } from '../components/tickets/TicketFormModal'
import { CustomerCard, TicketDetailsCard, TicketPropertiesCard } from '../components/tickets/TicketSidePanels'
import { PriorityBadge, StatusBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { isDone } from '../lib/metrics'
import { useAppStore } from '../store/useAppStore'
import { useLookups } from '../store/useLookups'
import type { TicketChanges } from '../types'

export function TicketDetailPage() {
  const { ticketId = '' } = useParams()
  const { data, updateTicket, deleteTicket, addMessage } = useAppStore()
  const { customerById } = useLookups()
  const { notify } = useLayout()
  const navigate = useNavigate()
  const location = useLocation()
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Return to the list with the filters the user came from, when known.
  const listSearch = (location.state as { listSearch?: string } | null)?.listSearch ?? ''
  const listPath = `/tickets${listSearch}`

  const ticket = data.tickets.find((t) => t.id === ticketId)

  if (!ticket) {
    return (
      <>
        <PageHeader title="Ticket not found" breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Tickets', to: listPath }, { label: ticketId }]} />
        <Card bodyClassName="">
          <EmptyState
            icon={FileQuestion}
            title={`${ticketId} does not exist`}
            description="It may have been deleted, or the link is incorrect."
            action={<Link to={listPath} className="text-sm font-medium text-blue-600 hover:text-blue-700">Back to tickets</Link>}
          />
        </Card>
      </>
    )
  }

  const customer = customerById.get(ticket.customerId)
  const messages = data.messages.filter((m) => m.ticketId === ticket.id)
  const activities = data.activities.filter((a) => a.ticketId === ticket.id)
  const otherTickets = data.tickets.filter((t) => t.customerId === ticket.customerId && t.id !== ticket.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const done = isDone(ticket)

  const change = (changes: TicketChanges, message: string) => {
    updateTicket(ticket.id, changes)
    notify(message)
  }

  const handleDelete = () => {
    deleteTicket(ticket.id)
    setConfirmDelete(false)
    navigate(listPath, { replace: true })
    notify(`${ticket.id} deleted.`)
  }

  return (
    <>
      <PageHeader
        title={ticket.subject}
        breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Tickets', to: listPath }, { label: ticket.id }]}
        description={
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="font-mono text-xs text-slate-500">{ticket.id}</span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <span className="text-xs text-slate-500">{ticket.category}</span>
          </span>
        }
        actions={
          <>
            <Button onClick={() => setEditOpen(true)}>
              <Pencil className="size-4" /> Edit
            </Button>
            {done ? (
              <Button onClick={() => change({ status: 'open' }, `${ticket.id} reopened.`)}>
                <RotateCcw className="size-4" /> Reopen
              </Button>
            ) : (
              <Button variant="primary" onClick={() => change({ status: 'resolved' }, `${ticket.id} resolved.`)}>
                <CircleCheck className="size-4" /> Resolve
              </Button>
            )}
            <Button variant="dangerGhost" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="size-4" /> Delete
            </Button>
          </>
        }
      />

      {/* Phones: properties → conversation → customer/details. Desktop: two columns. */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 xl:grid-rows-[auto_1fr]">
        <div className="min-w-0 xl:col-start-3 xl:row-start-1">
          <TicketPropertiesCard ticket={ticket} agents={data.agents} onChange={(c) => change(c, `${ticket.id} updated.`)} />
        </div>

        <div className="min-w-0 space-y-6 xl:col-span-2 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          <TicketConversation ticket={ticket} customer={customer} messages={messages} />
          <MessageComposer
            customerName={customer?.name ?? 'the customer'}
            onSubmit={(kind, body) => {
              addMessage(ticket.id, kind, body)
              notify(kind === 'reply' ? 'Reply saved as a local demo record.' : 'Internal note added.')
            }}
          />
          <Card title="Activity timeline" description="Every change made to this ticket">
            <ActivityFeed activities={activities} linkTickets={false} />
          </Card>
        </div>

        <div className="min-w-0 space-y-6 xl:col-start-3 xl:row-start-2">
          <CustomerCard customer={customer} otherTickets={otherTickets} />
          <TicketDetailsCard ticket={ticket} />
        </div>
      </div>

      <TicketFormModal
        open={editOpen}
        ticket={ticket}
        onClose={() => setEditOpen(false)}
        onSaved={(_, mode) => notify(mode === 'updated' ? `${ticket.id} updated.` : 'No changes to save.')}
      />
      <ConfirmDialog
        open={confirmDelete}
        tone="danger"
        title={`Delete ${ticket.id}?`}
        message={`“${ticket.subject}” and its ${messages.length} ${messages.length === 1 ? 'message' : 'messages'} and notes will be permanently removed from this browser's demo data. This cannot be undone.`}
        confirmLabel="Delete ticket"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  )
}
