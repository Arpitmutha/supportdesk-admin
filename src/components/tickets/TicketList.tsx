import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { formatDateTime, formatRelative } from '../../lib/format'
import type { SortDir, SortKey } from '../../lib/tickets'
import { useLookups } from '../../store/useLookups'
import type { Ticket } from '../../types'
import { Avatar } from '../ui/Avatar'
import { PriorityBadge, StatusBadge } from '../ui/Badge'

interface TicketListProps {
  tickets: Ticket[]
  sort: SortKey
  dir: SortDir
  onSort: (key: SortKey) => void
}

function SortHeader({ label, sortKey, sort, dir, onSort, align = 'left' }: { label: string; sortKey: SortKey; sort: SortKey; dir: SortDir; onSort: (k: SortKey) => void; align?: 'left' | 'right' }) {
  const active = sort === sortKey
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <th scope="col" aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={`px-3 py-2.5 font-medium ${align === 'right' ? 'text-right' : ''}`}>
      <button onClick={() => onSort(sortKey)} className={`inline-flex items-center gap-1 rounded hover:text-slate-900 ${active ? 'text-slate-900' : ''}`}>
        {label}
        <Icon className={`size-3.5 ${active ? 'text-blue-600' : 'text-slate-300'}`} />
      </button>
    </th>
  )
}

function Assignee({ agentId }: { agentId: string | null }) {
  const { agentById } = useLookups()
  const agent = agentId ? agentById.get(agentId) : undefined
  return agent ? (
    <span className="flex items-center gap-2 whitespace-nowrap text-slate-700">
      <Avatar name={agent.name} size="xs" /> <span className="truncate">{agent.name}</span>
    </span>
  ) : (
    <span className="text-xs italic text-slate-400">Unassigned</span>
  )
}

/** Desktop table (md and up) and a stacked card list for small screens, from the same data. */
export function TicketList({ tickets, sort, dir, onSort }: TicketListProps) {
  const { customerById } = useLookups()
  const navigate = useNavigate()
  const { search } = useLocation()
  const linkState = { listSearch: search }
  const sortProps = { sort, dir, onSort }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[860px] table-fixed text-left text-sm">
          <colgroup>
            <col />
            <col className="w-32" />
            <col className="w-28" />
            <col className="w-32" />
            <col className="w-44" />
            <col className="w-28" />
            <col className="w-28" />
          </colgroup>
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60 text-xs text-slate-500">
              <SortHeader label="Ticket" sortKey="subject" {...sortProps} />
              <SortHeader label="Status" sortKey="status" {...sortProps} />
              <SortHeader label="Priority" sortKey="priority" {...sortProps} />
              <th scope="col" className="px-3 py-2.5 font-medium">Category</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Assignee</th>
              <SortHeader label="Created" sortKey="created" {...sortProps} />
              <SortHeader label="Updated" sortKey="updated" {...sortProps} />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tickets.map((t) => {
              const customer = customerById.get(t.customerId)
              return (
                <tr
                  key={t.id}
                  onClick={(e) => {
                    // Let real links and modifier-clicks behave normally.
                    if ((e.target as HTMLElement).closest('a') || e.metaKey || e.ctrlKey) return
                    navigate(`/tickets/${t.id}`, { state: linkState })
                  }}
                  className="cursor-pointer hover:bg-slate-50/80"
                >
                  <td className="px-3 py-3 pl-4">
                    <Link to={`/tickets/${t.id}`} state={linkState} className="block truncate font-medium text-slate-900 hover:text-blue-700" title={t.subject}>
                      {t.subject}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      <span className="font-mono">{t.id}</span> · {customer?.name ?? 'Unknown customer'} · {customer?.company}
                    </p>
                  </td>
                  <td className="px-3 py-3"><StatusBadge status={t.status} /></td>
                  <td className="px-3 py-3"><PriorityBadge priority={t.priority} /></td>
                  <td className="truncate px-3 py-3 text-slate-600">{t.category}</td>
                  <td className="px-3 py-3"><Assignee agentId={t.assigneeId} /></td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500" title={formatDateTime(t.createdAt)}>{formatRelative(t.createdAt)}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500" title={formatDateTime(t.updatedAt)}>{formatRelative(t.updatedAt)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-slate-100 md:hidden">
        {tickets.map((t) => {
          const customer = customerById.get(t.customerId)
          return (
            <li key={t.id}>
              <Link to={`/tickets/${t.id}`} state={linkState} className="block px-4 py-3.5 active:bg-slate-50">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 font-medium text-slate-900">{t.subject}</p>
                  <StatusBadge status={t.status} />
                </div>
                <p className="mt-1 truncate text-xs text-slate-500">
                  <span className="font-mono">{t.id}</span> · {customer?.name} · {customer?.company}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                  <PriorityBadge priority={t.priority} />
                  <Assignee agentId={t.assigneeId} />
                  <span className="ml-auto text-slate-400">{formatRelative(t.createdAt)}</span>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
