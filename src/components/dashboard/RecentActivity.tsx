import { ArrowRightLeft, CircleCheck, CirclePlus, Lock, UserPlus, type LucideIcon } from 'lucide-react'
import { formatDateTime, formatRelative } from '../../lib/format'
import type { Activity, ActivityType } from '../../types'
import { Card } from '../ui/Card'

const TYPE_META: Record<ActivityType, { icon: LucideIcon; className: string }> = {
  ticket_created: { icon: CirclePlus, className: 'bg-blue-50 text-blue-600' },
  ticket_assigned: { icon: UserPlus, className: 'bg-violet-50 text-violet-600' },
  status_changed: { icon: ArrowRightLeft, className: 'bg-orange-50 text-orange-600' },
  ticket_resolved: { icon: CircleCheck, className: 'bg-emerald-50 text-emerald-600' },
  ticket_closed: { icon: Lock, className: 'bg-slate-100 text-slate-500' },
}

export function RecentActivity({ activities, limit = 8 }: { activities: Activity[]; limit?: number }) {
  const items = [...activities].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit)

  return (
    <Card title="Recent activity" description="Latest changes across all tickets" className="flex flex-col">
      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">No activity yet.</p>
      ) : (
        <ol className="relative space-y-4">
          <span className="absolute bottom-2 left-[13px] top-2 w-px bg-slate-100" aria-hidden />
          {items.map((a) => {
            const meta = TYPE_META[a.type]
            const Icon = meta.icon
            return (
              <li key={a.id} className="relative flex gap-3">
                <span className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${meta.className}`}>
                  <Icon className="size-3.5" />
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className="text-sm leading-snug text-slate-700">
                    <span className="font-medium text-slate-900">{a.actor}</span> {a.message}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400" title={formatDateTime(a.createdAt)}>{formatRelative(a.createdAt)}</p>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}
