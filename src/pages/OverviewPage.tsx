import { CircleCheck, CircleDot, Inbox, Loader, Plus, Smile, Timer } from 'lucide-react'
import { lazy, Suspense, useMemo } from 'react'
import { AgentWorkload } from '../components/dashboard/AgentWorkload'
import { RecentActivity } from '../components/dashboard/RecentActivity'
import { RecentTicketsTable } from '../components/dashboard/RecentTicketsTable'
import { StatCard } from '../components/dashboard/StatCard'
import { useLayout } from '../components/layout/layoutContext'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { ChartSkeleton } from '../components/ui/Skeleton'
import { formatHours } from '../lib/format'
import { averageResolutionHours, comparePeriods, countByStatus, csatScore, isDone, unassignedActive } from '../lib/metrics'
import { useAppStore } from '../store/useAppStore'

// Recharts is only needed for these two cards, so it loads in its own chunk.
const TicketVolumeChart = lazy(() => import('../components/dashboard/TicketVolumeChart').then((m) => ({ default: m.TicketVolumeChart })))
const StatusDistribution = lazy(() => import('../components/dashboard/StatusDistribution').then((m) => ({ default: m.StatusDistribution })))

export function OverviewPage() {
  const { data } = useAppStore()
  const { openCreateTicket } = useLayout()
  const { tickets, customers, agents, activities } = data

  const stats = useMemo(() => {
    const counts = countByStatus(tickets)
    const done = tickets.filter(isDone)
    const inProgressAgents = new Set(tickets.filter((t) => t.status === 'in_progress' && t.assigneeId).map((t) => t.assigneeId)).size
    return {
      total: tickets.length,
      counts,
      resolvedTotal: counts.resolved + counts.closed,
      created7d: comparePeriods(tickets, (t) => t.createdAt),
      resolved7d: comparePeriods(tickets, (t) => t.resolvedAt),
      unassigned: unassignedActive(tickets),
      inProgressAgents,
      avgResolution: averageResolutionHours(done),
      resolvedWithTime: done.filter((t) => t.resolvedAt).length,
      csat: csatScore(tickets),
    }
  }, [tickets])

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <>
      <PageHeader
        title="Overview"
        description={`Support performance across ${customers.length} customers and ${agents.length} agents · ${today}`}
        breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Overview' }]}
        actions={
          <Button variant="primary" onClick={openCreateTicket}>
            <Plus className="size-4" /> Create ticket
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          label="Total tickets"
          value={stats.total}
          icon={Inbox}
          iconClassName="bg-slate-100 text-slate-600"
          change={stats.created7d.change}
          changeLabel="vs prev. 7 days"
          hint={stats.created7d.change === null ? `${stats.created7d.current} created in last 7 days` : undefined}
        />
        <StatCard
          label="Open"
          value={stats.counts.open}
          icon={CircleDot}
          iconClassName="bg-blue-50 text-blue-600"
          hint={stats.unassigned > 0 ? `${stats.unassigned} awaiting assignment` : 'All assigned'}
        />
        <StatCard
          label="In progress"
          value={stats.counts.in_progress}
          icon={Loader}
          iconClassName="bg-orange-50 text-orange-600"
          hint={`Being worked on by ${stats.inProgressAgents} ${stats.inProgressAgents === 1 ? 'agent' : 'agents'}`}
        />
        <StatCard
          label="Resolved"
          value={stats.resolvedTotal}
          icon={CircleCheck}
          iconClassName="bg-emerald-50 text-emerald-600"
          hint={`${stats.resolved7d.current} in last 7 days · incl. ${stats.counts.closed} closed`}
        />
        <StatCard
          label="Avg. resolution time"
          value={formatHours(stats.avgResolution)}
          icon={Timer}
          iconClassName="bg-violet-50 text-violet-600"
          hint={`Across ${stats.resolvedWithTime} resolved tickets`}
        />
        <StatCard
          label="Customer satisfaction"
          value={stats.csat.score === null ? '—' : `${Math.round(stats.csat.score)}%`}
          icon={Smile}
          iconClassName="bg-amber-50 text-amber-600"
          hint={`${stats.csat.responses} sample ratings · 4–5 stars counted as satisfied`}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <Suspense fallback={<ChartSkeleton className="h-[26rem]" />}>
            <TicketVolumeChart tickets={tickets} />
          </Suspense>
        </div>
        <Suspense fallback={<ChartSkeleton className="h-[26rem]" />}>
          <StatusDistribution tickets={tickets} />
        </Suspense>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <RecentTicketsTable tickets={tickets} />
        </div>
        <RecentActivity activities={activities} />
      </div>

      <div className="mt-6">
        <AgentWorkload tickets={tickets} agents={agents} />
      </div>
    </>
  )
}
