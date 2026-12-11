import { AVAILABILITY_META } from '../../lib/constants'
import { formatHours } from '../../lib/format'
import { agentWorkload, unassignedActive } from '../../lib/metrics'
import type { Agent, Ticket } from '../../types'
import { Avatar } from '../ui/Avatar'
import { Card } from '../ui/Card'

function loadTone(utilization: number) {
  if (utilization >= 90) return { bar: 'bg-red-500', text: 'text-red-700', label: 'At capacity' }
  if (utilization >= 60) return { bar: 'bg-amber-400', text: 'text-amber-700', label: 'Busy' }
  return { bar: 'bg-blue-500', text: 'text-slate-500', label: 'Available' }
}

export function AgentWorkload({ tickets, agents }: { tickets: Ticket[]; agents: Agent[] }) {
  const rows = agentWorkload(tickets, agents)
  const unassigned = unassignedActive(tickets)

  return (
    <Card
      title="Support agent workload"
      description="Active tickets (open + in progress) against each agent's capacity"
      action={
        unassigned > 0 ? (
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20">
            {unassigned} active {unassigned === 1 ? 'ticket' : 'tickets'} unassigned
          </span>
        ) : null
      }
      bodyClassName=""
    >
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
            {rows.map((r) => {
              const tone = loadTone(r.utilization)
              const avail = AVAILABILITY_META[r.agent.availability]
              return (
                <tr key={r.agent.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={r.agent.name} />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{r.agent.name}</p>
                        <p className="truncate text-xs text-slate-500">{r.agent.team}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                      <span className={`size-2 rounded-full ${avail.dot}`} aria-hidden /> {avail.label}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"
                        role="meter"
                        aria-valuemin={0}
                        aria-valuemax={r.agent.capacity}
                        aria-valuenow={r.active}
                        aria-label={`${r.agent.name}: ${r.active} of ${r.agent.capacity} active tickets`}
                      >
                        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${Math.min(100, r.utilization)}%` }} />
                      </div>
                      <span className="w-12 shrink-0 text-right text-xs tabular-nums text-slate-700">
                        <span className="font-semibold text-slate-900">{r.active}</span>/{r.agent.capacity}
                      </span>
                    </div>
                    <p className={`mt-1 text-[11px] ${tone.text}`}>
                      {tone.label} · {r.open} open, {r.inProgress} in progress
                    </p>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-700">{r.resolved}</td>
                  <td className="px-3 py-3 text-right tabular-nums text-slate-700">{formatHours(r.avgResolutionHours)}</td>
                  <td className="px-5 py-3 text-right tabular-nums text-slate-700">{r.csat === null ? '—' : `${Math.round(r.csat)}%`}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
