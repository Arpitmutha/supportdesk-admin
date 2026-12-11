import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TrendPoint } from '../../lib/analytics'

const SERIES = [
  { key: 'created', label: 'Created', color: 'var(--color-series-1)' },
  { key: 'resolved', label: 'Resolved', color: 'var(--color-series-3)' },
] as const

/** Created vs resolved per bucket. Colours, grid and ink come from theme variables (light and dark). */
export function TrendChart({ points, caption }: { points: TrendPoint[]; caption: string }) {
  const totals = points.reduce((acc, p) => ({ created: acc.created + p.created, resolved: acc.resolved + p.resolved }), { created: 0, resolved: 0 })
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 rounded-full" style={{ background: s.color }} aria-hidden />
            {s.label}
            <span className="font-semibold tabular-nums text-slate-900" data-series={s.key}>{totals[s.key]}</span>
          </span>
        ))}
      </div>
      <div className="h-64" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: 'var(--chart-axis)' }} tick={{ fill: 'var(--chart-ink)', fontSize: 11 }} interval="preserveStartEnd" minTickGap={18} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-ink)', fontSize: 11 }} width={44} />
            <Tooltip
              cursor={{ stroke: 'var(--chart-cursor)', strokeWidth: 1 }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as TrendPoint | undefined
                if (!active || !p) return null
                return (
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                    <p className="mb-1 font-medium text-slate-900">{p.rangeLabel}</p>
                    {SERIES.map((s) => (
                      <p key={s.key} className="flex items-center gap-2 text-slate-600">
                        <span className="h-0.5 w-3 rounded-full" style={{ background: s.color }} />
                        {s.label}
                        <span className="ml-auto pl-4 font-semibold tabular-nums text-slate-900">{p[s.key]}</span>
                      </p>
                    ))}
                  </div>
                )
              }}
            />
            {SERIES.map((s) => (
              <Line
                key={s.key}
                type="linear"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                dot={points.length <= 12 ? { r: 3, strokeWidth: 0, fill: s.color } : false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--color-white)' }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr><th>Period</th><th>Created</th><th>Resolved</th></tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.rangeLabel}><td>{p.rangeLabel}</td><td>{p.created}</td><td>{p.resolved}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
