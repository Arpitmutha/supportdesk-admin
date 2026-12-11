import {
  ArrowRightLeft,
  CircleCheck,
  CirclePlus,
  Flag,
  Lock,
  MessageSquare,
  NotebookPen,
  PencilLine,
  RotateCcw,
  Trash2,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { formatDateTime, formatRelative } from '../../lib/format'
import { useLookups } from '../../store/useLookups'
import type { Activity, ActivityType } from '../../types'

const TYPE_META: Record<ActivityType, { icon: LucideIcon; className: string }> = {
  ticket_created: { icon: CirclePlus, className: 'bg-blue-50 text-blue-600' },
  ticket_assigned: { icon: UserPlus, className: 'bg-violet-50 text-violet-600' },
  status_changed: { icon: ArrowRightLeft, className: 'bg-orange-50 text-orange-600' },
  priority_changed: { icon: Flag, className: 'bg-amber-50 text-amber-700' },
  ticket_updated: { icon: PencilLine, className: 'bg-slate-100 text-slate-600' },
  ticket_resolved: { icon: CircleCheck, className: 'bg-emerald-50 text-emerald-600' },
  ticket_reopened: { icon: RotateCcw, className: 'bg-blue-50 text-blue-600' },
  ticket_closed: { icon: Lock, className: 'bg-slate-100 text-slate-500' },
  reply_added: { icon: MessageSquare, className: 'bg-sky-50 text-sky-600' },
  note_added: { icon: NotebookPen, className: 'bg-amber-50 text-amber-700' },
  ticket_deleted: { icon: Trash2, className: 'bg-red-50 text-red-600' },
}

/** Turns the ticket id inside an activity message into a link while the ticket still exists. */
function linkTicketId(message: string, ticketId: string, linkable: boolean): ReactNode {
  if (!linkable || !message.includes(ticketId)) return message
  const parts = message.split(ticketId)
  return parts.map((part, i) => (
    <Fragment key={i}>
      {part}
      {i < parts.length - 1 && (
        <Link to={`/tickets/${ticketId}`} className="font-medium text-blue-600 hover:underline">
          {ticketId}
        </Link>
      )}
    </Fragment>
  ))
}

interface ActivityFeedProps {
  activities: Activity[]
  limit?: number
  /** Link ticket ids to their pages (off on the ticket page itself) */
  linkTickets?: boolean
  emptyText?: string
}

export function ActivityFeed({ activities, limit, linkTickets = true, emptyText = 'No activity yet.' }: ActivityFeedProps) {
  const { ticketIds } = useLookups()
  const sorted = [...activities].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const items = limit ? sorted.slice(0, limit) : sorted

  if (items.length === 0) return <p className="py-8 text-center text-sm text-slate-500">{emptyText}</p>

  return (
    <ol className="relative space-y-4">
      <span className="absolute bottom-2 left-[13px] top-2 w-px bg-slate-100" aria-hidden />
      {items.map((a) => {
        const meta = TYPE_META[a.type] ?? TYPE_META.ticket_updated
        const Icon = meta.icon
        return (
          <li key={a.id} className="relative flex gap-3">
            <span className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${meta.className}`}>
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm leading-snug text-slate-700">
                <span className="font-medium text-slate-900">{a.actor}</span> {linkTicketId(a.message, a.ticketId, linkTickets && ticketIds.has(a.ticketId))}
              </p>
              <p className="mt-0.5 text-xs text-slate-400" title={formatDateTime(a.createdAt)}>
                {formatRelative(a.createdAt)}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
