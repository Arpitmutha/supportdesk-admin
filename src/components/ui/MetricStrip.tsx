import type { ReactNode } from 'react'
import { InfoTip } from './InfoTip'

export interface Metric {
  label: string
  value: ReactNode
  hint?: ReactNode
  /** How the figure is calculated, shown in a tooltip next to the label */
  info?: string
}

const COLUMNS: Record<number, string> = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'sm:grid-cols-3 lg:grid-cols-5',
  6: 'sm:grid-cols-3 xl:grid-cols-6',
}

/** A compact row of figures inside one bordered panel — lighter than a grid of cards. */
export function MetricStrip({ metrics, className = '' }: { metrics: Metric[]; className?: string }) {
  return (
    <dl
      className={`grid grid-cols-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${COLUMNS[metrics.length] ?? 'lg:grid-cols-4'} ${className}`}
    >
      {metrics.map((m) => (
        <div key={m.label} className="-ml-px -mt-px border-l border-t border-slate-100 px-4 py-3">
          <dt className="flex items-center gap-1 text-xs font-medium text-slate-500">
            <span>{m.label}</span>
            {m.info && <InfoTip text={m.info} label={m.label} />}
          </dt>
          <dd className="mt-1 text-xl font-semibold tracking-tight text-slate-900">{m.value}</dd>
          {m.hint && <dd className="mt-0.5 text-xs text-slate-500">{m.hint}</dd>}
        </div>
      ))}
    </dl>
  )
}
