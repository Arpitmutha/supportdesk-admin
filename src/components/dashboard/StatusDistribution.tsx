import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { STATUS_META } from '../../lib/constants'
import { statusDistribution, type StatusSlice } from '../../lib/metrics'
import type { Ticket } from '../../types'
import { Card } from '../ui/Card'

export function StatusDistribution({ tickets }: { tickets: Ticket[] }) {
  const slices = statusDistribution(tickets)
  const total = tickets.length

  return (
    <Card title="Status distribution" description={`All ${total} tickets by current status`}>
      <div className="relative mx-auto h-44 w-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices.filter((s) => s.count > 0)}
              dataKey="count"
              nameKey="status"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={2}
              cornerRadius={3}
              stroke="var(--color-white)"
              strokeWidth={2}
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
            >
              {slices
                .filter((s) => s.count > 0)
                .map((s) => (
                  <Cell key={s.status} fill={STATUS_META[s.status].color} />
                ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                const s = payload?.[0]?.payload as StatusSlice | undefined
                if (!active || !s) return null
                return (
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                    <p className="font-medium text-slate-900">{STATUS_META[s.status].label}</p>
                    <p className="text-slate-600">{s.count} tickets · {Math.round(s.percent)}%</p>
                  </div>
                )
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold text-slate-900">{total}</span>
          <span className="text-xs text-slate-500">tickets</span>
        </div>
      </div>

      <ul className="mt-5 space-y-2.5">
        {slices.map((s) => (
          <li key={s.status} className="flex items-center gap-2.5 text-sm">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: STATUS_META[s.status].color }} aria-hidden />
            <span className="flex-1 text-slate-600">{STATUS_META[s.status].label}</span>
            <span className="font-semibold tabular-nums text-slate-900">{s.count}</span>
            <span className="w-10 text-right text-xs tabular-nums text-slate-500">{Math.round(s.percent)}%</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
