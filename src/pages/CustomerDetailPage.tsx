import { Pencil, Plus, Star, Trash2, UserX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ActivityFeed } from '../components/activity/ActivityFeed'
import { CustomerFormModal } from '../components/customers/CustomerFormModal'
import { useLayout } from '../components/layout/layoutContext'
import { PageHeader } from '../components/layout/PageHeader'
import { CompactTicketTable } from '../components/tickets/CompactTicketTable'
import { TicketFormModal } from '../components/tickets/TicketFormModal'
import { Avatar } from '../components/ui/Avatar'
import { PlanBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { MetricStrip } from '../components/ui/MetricStrip'
import { Modal } from '../components/ui/Modal'
import { formatDate, formatDateTime, formatHours, formatRelative } from '../lib/format'
import { CSAT_NOTE } from '../lib/constants'
import { averageResolutionHours, csatScore, isActive, isDone } from '../lib/metrics'
import { useAppStore } from '../store/useAppStore'

type TicketView = 'active' | 'resolved' | 'all'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3 py-2 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words text-slate-800">{children}</dd>
    </div>
  )
}

const notProvided = <span className="text-slate-400">Not provided</span>

export function CustomerDetailPage() {
  const { customerId = '' } = useParams()
  const { data, deleteCustomer } = useAppStore()
  const { notify } = useLayout()
  const navigate = useNavigate()
  const location = useLocation()
  const [editOpen, setEditOpen] = useState(false)
  const [ticketOpen, setTicketOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [view, setView] = useState<TicketView>('active')

  const listSearch = (location.state as { listSearch?: string } | null)?.listSearch ?? ''
  const listPath = `/customers${listSearch}`
  const customer = data.customers.find((c) => c.id === customerId)

  const tickets = useMemo(
    () => data.tickets.filter((t) => t.customerId === customerId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [data.tickets, customerId],
  )
  const ticketIds = useMemo(() => new Set(tickets.map((t) => t.id)), [tickets])
  const activities = useMemo(() => data.activities.filter((a) => ticketIds.has(a.ticketId)), [data.activities, ticketIds])

  if (!customer) {
    return (
      <>
        <PageHeader title="Customer not found" breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Customers', to: listPath }, { label: customerId }]} />
        <Card bodyClassName="">
          <EmptyState
            icon={UserX}
            title={`${customerId} does not exist`}
            description="The customer may have been deleted, or the link is incorrect."
            action={<Link to={listPath} className="text-sm font-medium text-blue-600 hover:text-blue-700">Back to customers</Link>}
          />
        </Card>
      </>
    )
  }

  const active = tickets.filter(isActive)
  const resolved = tickets.filter(isDone)
  const rated = resolved.filter((t) => t.satisfaction !== null).sort((a, b) => (b.resolvedAt ?? '').localeCompare(a.resolvedAt ?? ''))
  const satisfaction = csatScore(tickets)
  const avgResolution = averageResolutionHours(resolved)
  const shown = view === 'active' ? active : view === 'resolved' ? resolved : tickets
  const blocked = tickets.length > 0

  const handleDelete = () => {
    if (!deleteCustomer(customer.id)) return
    setDeleteOpen(false)
    navigate(listPath, { replace: true })
    notify(`${customer.name} deleted.`)
  }

  const tabs: { key: TicketView; label: string; count: number }[] = [
    { key: 'active', label: 'Active', count: active.length },
    { key: 'resolved', label: 'Resolved', count: resolved.length },
    { key: 'all', label: 'All', count: tickets.length },
  ]

  return (
    <>
      <PageHeader
        title={customer.name}
        breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Customers', to: listPath }, { label: customer.name }]}
        description={
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="font-mono text-xs text-slate-500">{customer.id}</span>
            <PlanBadge plan={customer.plan} />
            <span className="text-xs text-slate-500">
              {customer.jobTitle ? `${customer.jobTitle} · ` : ''}
              {customer.company}
            </span>
          </span>
        }
        actions={
          <>
            <Button variant="primary" onClick={() => setTicketOpen(true)}>
              <Plus className="size-4" /> New ticket
            </Button>
            <Button onClick={() => setEditOpen(true)}>
              <Pencil className="size-4" /> Edit
            </Button>
            <Button variant="dangerGhost" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="size-4" /> Delete
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <MetricStrip
            metrics={[
              { label: 'Total tickets', value: tickets.length },
              { label: 'Active', value: active.length, hint: 'Open or in progress' },
              { label: 'Resolved', value: resolved.length, hint: 'Resolved or closed' },
              { label: 'Avg. resolution', value: formatHours(avgResolution), hint: avgResolution === null ? 'No resolved tickets yet' : `Across ${resolved.length} tickets` },
              {
                label: 'Satisfaction',
                value: satisfaction.score === null ? '—' : `${Math.round(satisfaction.score)}%`,
                hint: satisfaction.score === null ? 'No ratings yet' : `${satisfaction.responses} ${satisfaction.responses === 1 ? 'rating' : 'ratings'}`,
              },
            ]}
          />

          <Card
            title="Support history"
            bodyClassName=""
            action={
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="Show tickets">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setView(t.key)}
                    aria-pressed={view === t.key}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${view === t.key ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    {t.label} <span className="tabular-nums text-slate-400">{t.count}</span>
                  </button>
                ))}
              </div>
            }
          >
            <CompactTicketTable
              tickets={shown}
              showAssignee
              emptyText={tickets.length === 0 ? 'No tickets yet. Use “New ticket” to log this customer’s first request.' : `No ${view} tickets.`}
            />
          </Card>

          <Card title="Satisfaction history" description={CSAT_NOTE} bodyClassName="">
            {rated.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">No satisfaction ratings yet. Only the sample data contains ratings, so none will appear for new or newly resolved tickets.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {rated.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-2.5 text-sm">
                    <span className="flex items-center gap-0.5" role="img" aria-label={`${t.satisfaction} out of 5`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className={`size-3.5 ${n <= (t.satisfaction ?? 0) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} aria-hidden />
                      ))}
                    </span>
                    <Link to={`/tickets/${t.id}`} className="min-w-0 flex-1 truncate text-slate-800 hover:text-blue-700">
                      <span className="font-mono text-xs text-slate-500">{t.id}</span> {t.subject}
                    </Link>
                    <span className="text-xs text-slate-500">{t.resolvedAt ? formatDate(t.resolvedAt) : ''}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Recent support activity" description="Latest changes across this customer’s tickets">
            <ActivityFeed activities={activities} limit={10} emptyText="No support activity yet." />
          </Card>
        </div>

        <div className="order-first min-w-0 xl:order-none xl:col-start-3 xl:row-start-1">
          <Card title="Profile">
            <div className="mb-3 flex items-center gap-3">
              <Avatar name={customer.name} size="md" />
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{customer.name}</p>
                <p className="truncate text-xs text-slate-500">{customer.jobTitle ?? 'No job title'}</p>
              </div>
            </div>
            <dl className="divide-y divide-slate-100">
              <Row label="Email">
                <span className="break-all">{customer.email}</span>
              </Row>
              <Row label="Phone">{customer.phone ?? notProvided}</Row>
              <Row label="Company">{customer.company}</Row>
              <Row label="Location">{customer.location ?? notProvided}</Row>
              <Row label="Plan">
                <PlanBadge plan={customer.plan} />
              </Row>
              <Row label="Registered">
                <span title={formatDateTime(customer.createdAt)}>{formatDate(customer.createdAt)}</span>
              </Row>
              <Row label="Last activity">{tickets[0] ? formatRelative(tickets[0].updatedAt) : <span className="text-slate-400">No tickets yet</span>}</Row>
              <Row label="Customer ID">
                <span className="font-mono text-xs">{customer.id}</span>
              </Row>
            </dl>
          </Card>
        </div>
      </div>

      <CustomerFormModal
        open={editOpen}
        customer={customer}
        onClose={() => setEditOpen(false)}
        onSaved={(c, mode) => notify(mode === 'updated' ? `${c.name} updated.` : 'No changes to save.')}
      />
      <TicketFormModal
        open={ticketOpen}
        defaults={{ customerId: customer.id }}
        onClose={() => setTicketOpen(false)}
        onSaved={(t) => {
          setView('active')
          notify(`${t.id} created for ${customer.name}.`, { label: 'View ticket', to: `/tickets/${t.id}` })
        }}
      />

      {blocked ? (
        <Modal
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          size="sm"
          title={`${customer.name} can’t be deleted`}
          footer={
            <>
              <Button onClick={() => setDeleteOpen(false)}>Close</Button>
              <Button variant="primary" onClick={() => navigate(`/tickets?q=${encodeURIComponent(customer.name)}`)}>View their tickets</Button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-slate-600">
            This customer has <strong className="text-slate-900">{tickets.length} {tickets.length === 1 ? 'ticket' : 'tickets'}</strong>
            {active.length > 0 && ` (${active.length} still active)`}. Deleting the customer would leave that support history without an owner.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            To remove this customer, first delete their tickets, or move each ticket to another customer with <em>Edit</em> on the ticket page.
          </p>
        </Modal>
      ) : (
        <ConfirmDialog
          open={deleteOpen}
          tone="danger"
          title={`Delete ${customer.name}?`}
          message={`${customer.name} (${customer.company}) has no tickets and will be permanently removed from this browser's demo data. This cannot be undone.`}
          confirmLabel="Delete customer"
          onConfirm={handleDelete}
          onCancel={() => setDeleteOpen(false)}
        />
      )}
    </>
  )
}
