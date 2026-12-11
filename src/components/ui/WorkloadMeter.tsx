/** Load bands shared by every view that shows an agent's active tickets against capacity. */
function loadTone(utilization: number) {
  if (utilization >= 100) return { bar: 'bg-red-500', text: 'text-red-700', label: 'At capacity' }
  if (utilization >= 60) return { bar: 'bg-amber-400', text: 'text-amber-700', label: 'Busy' }
  return { bar: 'bg-blue-500', text: 'text-slate-500', label: 'Has capacity' }
}

interface WorkloadMeterProps {
  active: number
  capacity: number
  name: string
  showLabel?: boolean
  detail?: string
}

export function WorkloadMeter({ active, capacity, name, showLabel = true, detail }: WorkloadMeterProps) {
  const utilization = capacity ? (active / capacity) * 100 : 0
  const tone = loadTone(utilization)
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-3">
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={capacity}
          aria-valuenow={active}
          aria-label={`${name}: ${active} of ${capacity} active tickets`}
        >
          <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${Math.min(100, utilization)}%` }} />
        </div>
        <span className="w-12 shrink-0 text-right text-xs tabular-nums text-slate-700">
          <span className="font-semibold text-slate-900">{active}</span>/{capacity}
        </span>
      </div>
      {showLabel && (
        <p className={`mt-1 text-[11px] ${tone.text}`}>
          {tone.label}
          {detail && ` · ${detail}`}
        </p>
      )}
    </div>
  )
}
