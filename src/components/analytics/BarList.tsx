import type { ReactNode } from 'react'

export interface BarItem {
  key: string
  label: ReactNode
  /** Plain-text label for the hover title and screen readers */
  text: string
  count: number
  /** Share of the total, 0–100 */
  percent: number
  color?: string
}

/**
 * Horizontal bar list: one row per category, value and share printed beside each bar.
 * Bars are scaled to the largest row so small differences stay visible; one hue unless a
 * row carries its own identity colour (e.g. ticket status).
 */
export function BarList({ items, unit, label, showPercent = true }: { items: BarItem[]; unit: string; label: string; showPercent?: boolean }) {
  const max = Math.max(1, ...items.map((i) => i.count))
  return (
    <ul className="space-y-2.5" aria-label={label}>
      {items.map((item) => (
        <li key={item.key} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-3 text-sm" title={`${item.text}: ${item.count} ${unit} (${Math.round(item.percent)}%)`}>
          <span className="truncate text-slate-600">{item.label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
            <span
              className="block h-full rounded-full"
              style={{ width: `${(item.count / max) * 100}%`, background: item.color ?? 'var(--color-series-1)', minWidth: item.count ? 4 : 0 }}
            />
          </span>
          <span className="flex min-w-[4.5rem] items-baseline justify-end gap-2 tabular-nums">
            <span className="font-semibold text-slate-900">{item.count}</span>
            {showPercent && <span className="w-9 text-right text-xs text-slate-500">{Math.round(item.percent)}%</span>}
            <span className="sr-only">{unit}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
