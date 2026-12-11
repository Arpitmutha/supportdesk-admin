import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ticketVolume, type VolumePoint } from '../../lib/metrics'
import type { Ticket } from '../../types'
import { Card } from '../ui/Card'

const RANGES = {
  daily: { label: '14 days', granularity: 'day', buckets: 14 },
  weekly: { label: '8 weeks', granularity: 'week', buckets: 8 },
} as const

type RangeKey = keyof typeof RANGES

const SERIES = [
  { key: 'created', label: 'Created', color: 'var(--color-series-1)' },
  { key: 'resolved', label: 'Resolved', color: 'var(--color-series-3)' },
] as const

export function TicketVolumeChart({ tickets }: { tickets: Ticket[] }) {
  const [range, setRange] = useState<RangeKey>('daily')
  const cfg = RANGES[range]
  const points = useMemo(() => ticketVolume(tickets, cfg.granularity, cfg.buckets), [tickets, cfg])
  const totals = points.reduce((acc, p) => ({ created: acc.created + p.created, resolved: acc.resolved + p.resolved }), { created: 0, resolved: 0 })

  return (
    <Card
      title="Ticket volume"
      description={`Tickets created and resolved per ${cfg.granularity}, last ${cfg.label}`}
      action={
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="Time range">
          {(Object.keys(RANGES) as RangeKey[]).map((key) => (
            <button
              key={key}
              onClick={() => setRange(key)}
              aria-pressed={range === key}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                range === key ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {RANGES[key].label}
            </button>
          ))}
        </div>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 rounded-full" style={{ background: s.color }} aria-hidden />
            {s.label}
            <span className="font-semibold tabular-nums text-slate-900">{totals[s.key]}</span>
          </span>
        ))}
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: 'var(--chart-axis)' }}
              tick={{ fill: 'var(--chart-ink)', fontSize: 11 }}
              interval="preserveStartEnd"
              minTickGap={16}
            />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-ink)', fontSize: 11 }} width={44} />
            <Tooltip
              cursor={{ stroke: 'var(--chart-cursor)', strokeWidth: 1 }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as VolumePoint | undefined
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
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--color-white)' }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {/* Screen-reader table view of the chart */}
      <table className="sr-only">
        <caption>Tickets created and resolved, last {cfg.label}</caption>
        <thead>
          <tr><th>Period</th><th>Created</th><th>Resolved</th></tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.rangeLabel}><td>{p.rangeLabel}</td><td>{p.created}</td><td>{p.resolved}</td></tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
