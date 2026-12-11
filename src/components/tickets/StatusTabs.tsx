import { STATUS_META, STATUS_ORDER } from '../../lib/constants'
import type { TicketStatus } from '../../types'

interface StatusTabsProps {
  value: TicketStatus | 'all'
  counts: Record<TicketStatus, number>
  onChange: (status: TicketStatus | 'all') => void
}

export function StatusTabs({ value, counts, onChange }: StatusTabsProps) {
  const total = STATUS_ORDER.reduce((sum, s) => sum + counts[s], 0)
  const tabs: { key: TicketStatus | 'all'; label: string; count: number }[] = [
    { key: 'all', label: 'All tickets', count: total },
    ...STATUS_ORDER.map((s) => ({ key: s, label: STATUS_META[s].label, count: counts[s] })),
  ]
  return (
    <div className="overflow-x-auto border-b border-slate-100 px-4">
      <div role="tablist" aria-label="Filter by status" className="flex gap-1">
        {tabs.map((tab) => {
          const active = value === tab.key
          return (
            <button
              key={tab.key}
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.key)}
              className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
                active ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.key !== 'all' && <span className={`size-2 rounded-full ${STATUS_META[tab.key].dot}`} aria-hidden />}
              {tab.label}
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${active ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>{tab.count}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
