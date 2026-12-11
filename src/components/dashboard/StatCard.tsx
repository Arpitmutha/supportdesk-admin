import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface StatCardProps {
  label: string
  value: string | number
  icon: LucideIcon
  iconClassName: string
  /** Secondary line under the value */
  hint?: ReactNode
  /** Percentage change vs the previous period (neutral styling — direction only) */
  change?: number | null
  changeLabel?: string
}

export function StatCard({ label, value, icon: Icon, iconClassName, hint, change, changeLabel }: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-slate-500">{label}</p>
        <span className={`flex size-8 items-center justify-center rounded-lg ${iconClassName}`}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
        {change !== undefined && change !== null && (
          <span className="inline-flex items-center font-medium text-slate-700">
            {change >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {Math.abs(Math.round(change))}%
          </span>
        )}
        {change !== undefined && change !== null && changeLabel && <span>{changeLabel}</span>}
        {hint && <span>{hint}</span>}
      </div>
    </div>
  )
}
