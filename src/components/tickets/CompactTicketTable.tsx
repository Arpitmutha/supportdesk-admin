import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { formatDateTime, formatRelative } from '../../lib/format'
import { useLookups } from '../../store/useLookups'
import type { Ticket } from '../../types'
import { PriorityBadge, StatusBadge } from '../ui/Badge'

interface CompactTicketTableProps {
  tickets: Ticket[]
  /** Show the customer column (agent profile) */
  showCustomer?: boolean
  /** Show the assignee column (customer profile) */
  showAssignee?: boolean
  /** Extra trailing cell, e.g. a reassign control */
  action?: { header: string; render: (ticket: Ticket) => ReactNode }
  emptyText: string
}

/** Dense ticket table used on customer and agent profiles. Rows link to the ticket. */
export function CompactTicketTable({ tickets, showCustomer, showAssignee, action, emptyText }: CompactTicketTableProps) {
  const { customerById, agentById } = useLookups()
  // With a row action the table is tighter: the Updated column only appears on very wide screens.
  const updatedClass = action ? 'hidden 2xl:table-cell' : ''
  if (tickets.length === 0) return <p className="px-5 py-8 text-center text-sm text-slate-500">{emptyText}</p>

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-xs text-slate-500">
            <th scope="col" className="px-5 py-2 font-medium">Ticket</th>
            <th scope="col" className="px-3 py-2 font-medium">Status</th>
            <th scope="col" className="px-3 py-2 font-medium">Priority</th>
            {showCustomer && <th scope="col" className="px-3 py-2 font-medium">Customer</th>}
            {showAssignee && <th scope="col" className="px-3 py-2 font-medium">Assignee</th>}
            <th scope="col" className={`px-3 py-2 font-medium ${updatedClass}`}>Updated</th>
            {action && <th scope="col" className="px-3 py-2 pr-5 font-medium">{action.header}</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tickets.map((t) => {
            const customer = customerById.get(t.customerId)
            const agent = t.assigneeId ? agentById.get(t.assigneeId) : undefined
            return (
              <tr key={t.id} className="hover:bg-slate-50/70">
                <td className={`${action ? 'max-w-[15rem]' : 'max-w-[18rem]'} px-5 py-2.5`}>
                  <Link to={`/tickets/${t.id}`} className="block truncate font-medium text-slate-900 hover:text-blue-700" title={t.subject}>
                    {t.subject}
                  </Link>
                  <span className="font-mono text-xs text-slate-500">{t.id}</span>
                </td>
                <td className="px-3 py-2.5"><StatusBadge status={t.status} /></td>
                <td className="px-3 py-2.5"><PriorityBadge priority={t.priority} /></td>
                {showCustomer && (
                  <td className="max-w-[12rem] truncate px-3 py-2.5">
                    {customer ? (
                      <Link to={`/customers/${customer.id}`} className="text-slate-700 hover:text-blue-700 hover:underline">{customer.name}</Link>
                    ) : (
                      <span className="text-slate-400">Unknown</span>
                    )}
                  </td>
                )}
                {showAssignee && (
                  <td className="whitespace-nowrap px-3 py-2.5">
                    {agent ? (
                      <Link to={`/agents/${agent.id}`} className="text-slate-700 hover:text-blue-700 hover:underline">{agent.name}</Link>
                    ) : (
                      <span className="text-xs italic text-slate-400">Unassigned</span>
                    )}
                  </td>
                )}
                <td className={`whitespace-nowrap px-3 py-2.5 text-xs text-slate-500 ${updatedClass}`} title={formatDateTime(t.updatedAt)}>{formatRelative(t.updatedAt)}</td>
                {action && <td className="px-3 py-2.5 pr-5">{action.render(t)}</td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
