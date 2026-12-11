import { AVAILABILITY_META, PLAN_META, PRIORITY_META, STATUS_META } from '../../lib/constants'
import type { AgentAvailability, CustomerPlan, TicketPriority, TicketStatus } from '../../types'

export function StatusBadge({ status }: { status: TicketStatus }) {
  const meta = STATUS_META[status]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.badge}`}>
      <span className={`size-1.5 rounded-full ${meta.dot}`} aria-hidden />
      {meta.label}
    </span>
  )
}

/** Priority shown as signal bars + label, so it never relies on color alone. */
export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const meta = PRIORITY_META[priority]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${meta.className}`}>
      <span className="flex items-end gap-px" aria-hidden>
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={`w-[3px] rounded-[1px] ${n <= meta.bars ? 'bg-current' : 'bg-slate-200'}`} style={{ height: 3 + n * 2 }} />
        ))}
      </span>
      {meta.label}
    </span>
  )
}

export function PlanBadge({ plan }: { plan: CustomerPlan }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${PLAN_META[plan].badge}`}>{plan}</span>
  )
}

/** Availability as a dot + label, so it never relies on color alone. */
export function AvailabilityBadge({ availability }: { availability: AgentAvailability }) {
  const meta = AVAILABILITY_META[availability]
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-600">
      <span className={`size-2 rounded-full ${meta.dot}`} aria-hidden /> {meta.label}
    </span>
  )
}
