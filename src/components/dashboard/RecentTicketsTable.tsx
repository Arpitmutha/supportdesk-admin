import { formatDateTime, formatRelative } from '../../lib/format'
import type { Agent, Customer, Ticket } from '../../types'
import { Avatar } from '../ui/Avatar'
import { PriorityBadge, StatusBadge } from '../ui/Badge'
import { Card } from '../ui/Card'

interface Props {
  tickets: Ticket[]
  customers: Customer[]
  agents: Agent[]
  limit?: number
}

export function RecentTicketsTable({ tickets, customers, agents, limit = 8 }: Props) {
  const customerById = new Map(customers.map((c) => [c.id, c]))
  const agentById = new Map(agents.map((a) => [a.id, a]))
  const recent = [...tickets].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit)

  return (
    <Card title="Recent tickets" description={`The ${recent.length} most recently created tickets`} bodyClassName="">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] table-fixed text-left text-sm">
          <colgroup>
            <col />
            <col className="w-24" />
            <col className="w-32" />
            <col className="w-44" />
            <col className="w-28" />
          </colgroup>
          <thead>
            <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
              <th scope="col" className="px-5 py-2.5 font-medium">Ticket</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Priority</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Assignee</th>
              <th scope="col" className="px-5 py-2.5 text-right font-medium">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {recent.map((t) => {
              const customer = customerById.get(t.customerId)
              const agent = t.assigneeId ? agentById.get(t.assigneeId) : undefined
              return (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3">
                    <p className="truncate font-medium text-slate-900" title={t.subject}>{t.subject}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      <span className="font-mono">{t.id}</span> · {customer?.name ?? 'Unknown'} · {customer?.company}
                    </p>
                  </td>
                  <td className="px-3 py-3"><PriorityBadge priority={t.priority} /></td>
                  <td className="px-3 py-3"><StatusBadge status={t.status} /></td>
                  <td className="px-3 py-3">
                    {agent ? (
                      <span className="flex items-center gap-2 whitespace-nowrap text-slate-700">
                        <Avatar name={agent.name} size="xs" /> {agent.name}
                      </span>
                    ) : (
                      <span className="text-xs italic text-slate-400">Unassigned</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right text-xs text-slate-500" title={formatDateTime(t.createdAt)}>
                    {formatRelative(t.createdAt)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
