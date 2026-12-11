import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatHours } from '../../lib/format'
import { agentWorkload, unassignedActive } from '../../lib/metrics'
import type { Agent, Ticket } from '../../types'
import { Avatar } from '../ui/Avatar'
import { AvailabilityBadge } from '../ui/Badge'
import { Card } from '../ui/Card'
import { WorkloadMeter } from '../ui/WorkloadMeter'

export function AgentWorkload({ tickets, agents }: { tickets: Ticket[]; agents: Agent[] }) {
  const rows = agentWorkload(tickets, agents)
  const unassigned = unassignedActive(tickets)

  return (
    <Card
      title="Support agent workload"
      description="Active tickets (open + in progress) against each agent's capacity"
      action={
        <div className="flex flex-wrap items-center gap-3">
          {unassigned > 0 && (
            <Link
              to="/tickets?assignee=unassigned"
              className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20 hover:bg-amber-100"
            >
              {unassigned} active {unassigned === 1 ? 'ticket' : 'tickets'} unassigned
            </Link>
          )}
          <Link to="/agents" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700">
            All agents <ArrowRight className="size-3.5" />
          </Link>
        </div>
      }
      bodyClassName=""
    >
      {rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">No support agents yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500">
                <th scope="col" className="px-5 py-2.5 font-medium">Agent</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Availability</th>
                <th scope="col" className="w-[30%] px-3 py-2.5 font-medium">Active load</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Resolved</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Avg. resolution</th>
                <th scope="col" className="px-5 py-2.5 text-right font-medium">CSAT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.agent.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={r.agent.name} />
                      <div className="min-w-0">
                        <Link to={`/agents/${r.agent.id}`} className="block truncate font-medium text-slate-900 hover:text-blue-700 hover:underline">
                          {r.agent.name}
                        </Link>
                        <p className="truncate text-xs text-slate-500">{r.agent.team}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3"><AvailabilityBadge availability={r.agent.availability} /></td>
                  <td className="px-3 py-3">
                    <WorkloadMeter active={r.active} capacity={r.agent.capacity} name={r.agent.name} detail={`${r.open} open, ${r.inProgress} in progress`} />
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-700">{r.resolved}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-700">{formatHours(r.avgResolutionHours)}</td>
                  <td className="px-5 py-3 text-right tabular-nums text-slate-700">{r.csat === null ? '—' : `${Math.round(r.csat)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
