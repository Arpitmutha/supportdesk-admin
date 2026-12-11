import { ArrowRight, Pencil, Trash2, UserPlus, UserX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AgentFormModal } from '../components/agents/AgentFormModal'
import { AgentSettingsCard } from '../components/agents/AgentSettingsCard'
import { AssignTicketsModal } from '../components/agents/AssignTicketsModal'
import { DeleteAgentModal } from '../components/agents/DeleteAgentModal'
import { useLayout } from '../components/layout/layoutContext'
import { PageHeader } from '../components/layout/PageHeader'
import { CompactTicketTable } from '../components/tickets/CompactTicketTable'
import { AvailabilityBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { compactSelectClass } from '../components/ui/formStyles'
import { MetricStrip } from '../components/ui/MetricStrip'
import { AVAILABILITY_META } from '../lib/constants'
import { formatHours } from '../lib/format'
import { agentWorkload, isActive, isDone } from '../lib/metrics'
import { sortTickets } from '../lib/tickets'
import { useAppStore } from '../store/useAppStore'

export function AgentDetailPage() {
  const { agentId = '' } = useParams()
  const { data, updateAgent, assignTickets } = useAppStore()
  const { notify } = useLayout()
  const navigate = useNavigate()
  const location = useLocation()
  const [editOpen, setEditOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const listSearch = (location.state as { listSearch?: string } | null)?.listSearch ?? ''
  const listPath = `/agents${listSearch}`
  const agent = data.agents.find((a) => a.id === agentId)
  const workload = useMemo(() => (agent ? agentWorkload(data.tickets, [agent])[0] : undefined), [data.tickets, agent])
  const mine = useMemo(() => data.tickets.filter((t) => t.assigneeId === agentId), [data.tickets, agentId])

  if (!agent || !workload) {
    return (
      <>
        <PageHeader title="Agent not found" breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Support Agents', to: listPath }, { label: agentId }]} />
        <Card bodyClassName="">
          <EmptyState
            icon={UserX}
            title={`${agentId} does not exist`}
            description="The agent may have been deleted, or the link is incorrect."
            action={<Link to={listPath} className="text-sm font-medium text-blue-600 hover:text-blue-700">Back to agents</Link>}
          />
        </Card>
      </>
    )
  }

  const activeTickets = sortTickets(mine.filter(isActive), 'priority', 'desc')
  const history = sortTickets(mine.filter(isDone), 'updated', 'desc')
  const others = data.agents.filter((a) => a.id !== agent.id)

  const reassign = (ticketId: string, target: string) => {
    const to = target === '' ? null : target
    assignTickets([ticketId], to)
    notify(to ? `${ticketId} reassigned to ${data.agents.find((a) => a.id === to)?.name}.` : `${ticketId} unassigned.`, { label: 'View ticket', to: `/tickets/${ticketId}` })
  }

  return (
    <>
      <PageHeader
        title={agent.name}
        breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Support Agents', to: listPath }, { label: agent.name }]}
        description={
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="font-mono text-xs text-slate-500">{agent.id}</span>
            <AvailabilityBadge availability={agent.availability} />
            <span className="text-xs text-slate-500">{agent.team}</span>
            <span className="break-all text-xs text-slate-500">{agent.email}</span>
          </span>
        }
        actions={
          <>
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
              { label: 'Active tickets', value: `${workload.active} / ${agent.capacity}`, hint: `${workload.open} open, ${workload.inProgress} in progress` },
              { label: 'Resolved', value: workload.resolved, hint: 'Resolved or closed' },
              {
                label: 'Avg. resolution',
                value: formatHours(workload.avgResolutionHours),
                hint: workload.avgResolutionHours === null ? 'No resolved tickets yet' : `Across ${workload.resolved} tickets`,
              },
              {
                label: 'Satisfaction',
                value: workload.csat === null ? '—' : `${Math.round(workload.csat)}%`,
                hint: workload.csat === null ? 'No feedback yet' : `${workload.ratings} sample ${workload.ratings === 1 ? 'rating' : 'ratings'}`,
              },
            ]}
          />

          <Card
            title="Assigned tickets"
            description="Open and in-progress tickets, highest priority first"
            bodyClassName=""
            action={
              <Button size="sm" onClick={() => setAssignOpen(true)}>
                <UserPlus className="size-4" /> Assign tickets
              </Button>
            }
          >
            <CompactTicketTable
              tickets={activeTickets}
              showCustomer
              emptyText={`${agent.name} has no active tickets. Use “Assign tickets” to give them work.`}
              action={{
                header: 'Reassign',
                render: (t) => (
                  <>
                    <label htmlFor={`reassign-${t.id}`} className="sr-only">Reassign {t.id}</label>
                    <select id={`reassign-${t.id}`} className={`${compactSelectClass} h-8 w-36 text-xs`} value={agent.id} onChange={(e) => reassign(t.id, e.target.value)}>
                      <option value={agent.id}>{agent.name}</option>
                      {others.map((a) => (
                        <option key={a.id} value={a.id}>{a.name} ({AVAILABILITY_META[a.availability].label})</option>
                      ))}
                      <option value="">Unassign</option>
                    </select>
                  </>
                ),
              }}
            />
          </Card>

          <Card
            title="Ticket history"
            description="Resolved and closed tickets handled by this agent"
            bodyClassName=""
            action={
              mine.length > 0 ? (
                <Link to={`/tickets?assignee=${agent.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700">
                  All {mine.length} in Tickets <ArrowRight className="size-3.5" />
                </Link>
              ) : null
            }
          >
            <CompactTicketTable tickets={history} showCustomer emptyText="No resolved tickets yet." />
          </Card>
        </div>

        <div className="order-first min-w-0 xl:order-none xl:col-start-3 xl:row-start-1">
          <AgentSettingsCard
            agent={agent}
            active={workload.active}
            onAvailability={(availability) => {
              updateAgent(agent.id, { availability })
              notify(`${agent.name} is now ${AVAILABILITY_META[availability].label.toLowerCase()}.`)
            }}
            onCapacity={(capacity) => {
              updateAgent(agent.id, { capacity })
              notify(`Capacity set to ${capacity} active tickets.`)
            }}
          />
        </div>
      </div>

      <AgentFormModal
        open={editOpen}
        agent={agent}
        onClose={() => setEditOpen(false)}
        onSaved={(a, mode) => notify(mode === 'updated' ? `${a.name} updated.` : 'No changes to save.')}
      />
      <AssignTicketsModal
        open={assignOpen}
        agent={agent}
        onClose={() => setAssignOpen(false)}
        onAssigned={(count) => notify(`${count} ${count === 1 ? 'ticket' : 'tickets'} assigned to ${agent.name}.`)}
      />
      <DeleteAgentModal
        open={deleteOpen}
        agent={agent}
        onClose={() => setDeleteOpen(false)}
        onReassigned={(count, target) => notify(`${count} ${count === 1 ? 'ticket' : 'tickets'} moved to ${target}.`)}
        onDeleted={() => {
          setDeleteOpen(false)
          navigate(listPath, { replace: true })
          notify(`${agent.name} deleted.`)
        }}
      />
    </>
  )
}
