import { CalendarRange, Download, RotateCcw, SearchX } from 'lucide-react'
import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BarList } from '../components/analytics/BarList'
import { useLayout } from '../components/layout/layoutContext'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { compactSelectClass } from '../components/ui/formStyles'
import { MetricStrip } from '../components/ui/MetricStrip'
import { ChartSkeleton } from '../components/ui/Skeleton'
import { WorkloadMeter } from '../components/ui/WorkloadMeter'
import { useUrlQuery } from '../hooks/useUrlQuery'
import {
  analyticsFiltersActive,
  buildReport,
  DEFAULT_ANALYTICS_QUERY,
  describeFilters,
  formatAverage,
  formatDays,
  formatPercent,
  parseAnalyticsQuery,
  RANGES,
  reportToCsv,
  serializeAnalyticsQuery,
  startOfDay,
  toDateInput,
  type AnalyticsQuery,
  type RangeKey,
} from '../lib/analytics'
import { CATEGORIES, CSAT_NOTE, STATUS_META } from '../lib/constants'
import { downloadCsv } from '../lib/csv'
import { formatHours } from '../lib/format'
import { useAppStore } from '../store/useAppStore'

// The trend chart is the only Recharts user here; load it in its own chunk.
const TrendChart = lazy(() => import('../components/analytics/TrendChart').then((m) => ({ default: m.TrendChart })))

const GRANULARITY_LABEL = { day: 'day', week: 'week', month: 'month' } as const

export function AnalyticsPage() {
  const { data } = useAppStore()
  const { notify } = useLayout()
  const { query, setQuery, replaceQuery } = useUrlQuery(parseAnalyticsQuery, serializeAnalyticsQuery)
  // One clock per visit, so every figure on the page is computed against the same "now".
  const [now] = useState(() => Date.now())
  const report = useMemo(() => buildReport(data.tickets, data.agents, query, now), [data.tickets, data.agents, query, now])
  const { kpis, period } = report
  const filters = describeFilters(query, data.agents)
  const empty = report.tickets.length === 0
  const today = toDateInput(now)
  const agentKnown = query.agent === 'all' || query.agent === 'unassigned' || data.agents.some((a) => a.id === query.agent)

  const chooseRange = (range: RangeKey) => {
    if (range !== 'custom') return setQuery({ range, from: '', to: '' })
    // Start the custom range from whatever is currently shown, so nothing jumps.
    const firstTicket = data.tickets.reduce((min, t) => Math.min(min, new Date(t.createdAt).getTime()), now)
    setQuery({ range, from: toDateInput(period.start ?? startOfDay(firstTicket)), to: query.to || today })
  }

  const handleExport = () => {
    downloadCsv(`supportdesk-analytics-${today}.csv`, reportToCsv(report, query, data.agents))
    notify(`Exported analytics for ${kpis.total} ${kpis.total === 1 ? 'ticket' : 'tickets'} to CSV.`)
  }

  const emptyBlock = (text = 'No tickets match these filters in this period.') => <p className="py-8 text-center text-sm text-slate-500">{text}</p>

  return (
    <>
      <PageHeader
        title="Analytics"
        breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Analytics' }]}
        description="Operational reporting on tickets, agents and customer satisfaction"
        actions={
          <Button onClick={handleExport} disabled={empty} title={empty ? 'Nothing to export for these filters' : undefined}>
            <Download className="size-4" /> Export CSV
          </Button>
        }
      />

      {/* Filters */}
      <section aria-label="Report filters" className="mb-6 rounded-xl border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 xl:flex-row xl:flex-wrap xl:items-center">
          <div className="flex flex-wrap gap-0.5 self-start rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => chooseRange(r.key)}
                aria-pressed={query.range === r.key}
                className={`shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  query.range === r.key ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {query.range === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="analytics-from" className="text-xs font-medium text-slate-500">From</label>
              <input id="analytics-from" type="date" max={query.to || today} value={query.from} onChange={(e) => setQuery({ from: e.target.value })} className={`${compactSelectClass} w-40`} aria-invalid={!!period.error} aria-describedby={period.error ? 'analytics-range-error' : undefined} />
              <label htmlFor="analytics-to" className="text-xs font-medium text-slate-500">to</label>
              <input id="analytics-to" type="date" min={query.from || undefined} max={today} value={query.to} onChange={(e) => setQuery({ to: e.target.value })} className={`${compactSelectClass} w-40`} aria-invalid={!!period.error} aria-describedby={period.error ? 'analytics-range-error' : undefined} />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 sm:flex">
            <label className="sr-only" htmlFor="analytics-category">Category</label>
            <select id="analytics-category" className={compactSelectClass} value={query.category} onChange={(e) => setQuery({ category: e.target.value as AnalyticsQuery['category'] })}>
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="analytics-agent">Agent</label>
            <select id="analytics-agent" className={compactSelectClass} value={query.agent} onChange={(e) => setQuery({ agent: e.target.value })}>
              <option value="all">All agents</option>
              <option value="unassigned">Unassigned</option>
              {!agentKnown && <option value={query.agent}>Unknown agent ({query.agent})</option>}
              {data.agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </div>

          <Button size="sm" variant="ghost" onClick={() => replaceQuery(DEFAULT_ANALYTICS_QUERY)} disabled={!analyticsFiltersActive(query)} className="xl:ml-auto">
            <RotateCcw className="size-3.5" /> Reset filters
          </Button>
        </div>
        {period.error && (
          <p id="analytics-range-error" role="alert" className="mt-2 text-xs text-red-600">{period.error}</p>
        )}
      </section>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="flex items-center gap-1.5 text-sm text-slate-600" data-testid="report-scope">
          <CalendarRange className="size-4 text-slate-400" />
          <span>
            Tickets created <span className="font-medium text-slate-900">{period.label}</span> · {filters.category} · {filters.agent}
          </span>
        </p>
        <details className="group text-sm">
          <summary className="cursor-pointer select-none text-xs font-medium text-blue-600 hover:text-blue-700">How these figures are calculated</summary>
          <div className="mt-2 max-w-xl rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-600 shadow-sm">
            <ul className="list-disc space-y-1 pl-4">
              <li>The report covers tickets <strong>created</strong> in the selected period (whole local days, today included) that match the category and agent filters.</li>
              <li>Resolution figures use the time a ticket was <strong>resolved or closed</strong>. The trend plots resolutions on that date.</li>
              <li>Backlog, ageing and workload show those tickets as they are <strong>now</strong>; age is measured from creation to now.</li>
              <li>Agent figures use the <strong>current assignee</strong>; earlier assignees are not credited.</li>
              <li>CSAT is the share of 1–5 ratings that are 4 or 5. Tickets without a rating are left out. {CSAT_NOTE}</li>
              <li>Everything is calculated live from this browser&apos;s demo data. Nothing is estimated or compared with fabricated history.</li>
            </ul>
          </div>
        </details>
      </div>

      {empty && !period.error && (
        <Card className="mb-6" bodyClassName="">
          <EmptyState
            icon={SearchX}
            title="No tickets in this report"
            description="No tickets were created in this period with these filters. Try a longer period or remove a filter."
            action={analyticsFiltersActive(query) ? <Button onClick={() => replaceQuery(DEFAULT_ANALYTICS_QUERY)}>Reset filters</Button> : undefined}
          />
        </Card>
      )}

      <MetricStrip
        className="mb-6"
        metrics={[
          { label: 'Total tickets', value: kpis.total, hint: 'Created in period', info: 'Number of tickets created in the selected period that match the category and agent filters.' },
          {
            label: 'Resolution rate',
            value: formatPercent(kpis.resolutionRate),
            hint: kpis.total ? `${kpis.resolved} of ${kpis.total} resolved` : 'No tickets',
            info: 'Resolved or closed tickets ÷ total tickets in this report. Reopened tickets count as active again.',
          },
          {
            label: 'Avg. resolution',
            value: formatHours(kpis.avgResolutionHours),
            hint: kpis.resolved ? `Across ${kpis.resolved} resolved` : 'No resolved tickets',
            info: 'Mean time from ticket creation to resolution (resolvedAt), over resolved and closed tickets in this report.',
          },
          { label: 'Active backlog', value: kpis.backlog, hint: 'Open or in progress now', info: 'Tickets in this report whose current status is Open or In Progress.' },
          {
            label: 'CSAT',
            value: formatPercent(kpis.csat),
            hint: kpis.ratings ? `${kpis.ratings} ${kpis.ratings === 1 ? 'rating' : 'ratings'}` : 'No ratings',
            info: `Share of ratings that are 4 or 5 out of 5, among tickets in this report that have a rating. ${CSAT_NOTE}`,
          },
          { label: 'Resolved tickets', value: kpis.resolved, hint: 'Resolved or closed', info: 'Tickets in this report whose status is Resolved or Closed.' },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          title="Created vs resolved"
          description={`Tickets in this report per ${GRANULARITY_LABEL[report.trend.granularity]}: created on their creation date, resolved on their resolution date`}
        >
          {empty ? (
            emptyBlock()
          ) : (
            <>
              <Suspense fallback={<ChartSkeleton className="h-72" />}>
                <TrendChart points={report.trend.points} caption={`Tickets created and resolved per ${report.trend.granularity}, ${period.label}`} />
              </Suspense>
              {report.trend.resolvedAfterPeriod > 0 && (
                <p className="mt-2 text-xs text-slate-500">
                  {report.trend.resolvedAfterPeriod} {report.trend.resolvedAfterPeriod === 1 ? 'ticket was' : 'tickets were'} resolved after the period ended. They count in the KPIs but fall outside this chart.
                </p>
              )}
            </>
          )}
        </Card>

        <Card title="By status" description="Current status of tickets in this report">
          {empty ? emptyBlock() : <BarList label="Tickets by status" unit="tickets" items={report.status.map((s) => ({ ...s, text: s.label, color: STATUS_META[s.key].color }))} />}
        </Card>

        <Card title="By category">
          {empty ? emptyBlock() : <BarList label="Tickets by category" unit="tickets" items={report.category.map((s) => ({ ...s, text: s.label }))} />}
        </Card>

        <Card title="By priority">
          {empty ? emptyBlock() : <BarList label="Tickets by priority" unit="tickets" items={report.priority.map((s) => ({ ...s, text: s.label }))} />}
        </Card>

        <Card title="Satisfaction ratings" description={report.satisfaction.ratings ? `Average ${formatAverage(report.satisfaction.average)} / 5 from ${report.satisfaction.ratings} ${report.satisfaction.ratings === 1 ? 'rating' : 'ratings'}` : 'Sample ratings recorded after resolution'}>
          {report.satisfaction.ratings === 0 ? (
            emptyBlock(empty ? undefined : 'No customer ratings for tickets in this report yet.')
          ) : (
            <BarList label="Satisfaction rating distribution" unit="ratings" items={report.satisfaction.slices.map((s) => ({ ...s, text: s.label }))} />
          )}
          <p className="mt-4 text-xs leading-relaxed text-slate-500">{CSAT_NOTE}</p>
        </Card>

        <Card className="xl:col-span-3" title="Agent performance" description="Tickets in this report by current assignee" bodyClassName="">
          {report.agents.length === 0 ? (
            emptyBlock(query.agent === 'unassigned' ? 'Showing unassigned tickets — no agent figures apply.' : 'No support agents to compare.')
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm" data-testid="agent-performance">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-500">
                    <th scope="col" className="px-5 py-2.5 font-medium">Agent</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Assigned</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Resolved</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Resolution rate</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Avg. resolution</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">CSAT</th>
                    <th scope="col" className="px-5 py-2.5 text-right font-medium">Active now</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.agents.map((a) => (
                    <tr key={a.id} className={a.assigned === 0 ? 'text-slate-400' : ''}>
                      <td className="px-5 py-2.5">
                        <Link to={`/agents/${a.id}`} className="font-medium text-slate-900 hover:text-blue-700">{a.name}</Link>
                        <span className="block text-xs text-slate-500">{a.team}</span>
                      </td>
                      <Num>{a.assigned}</Num>
                      <Num>{a.resolved}</Num>
                      <Num>{formatPercent(a.resolutionRate)}</Num>
                      <Num>{formatHours(a.avgResolutionHours)}</Num>
                      <Num>
                        {formatPercent(a.csat)}
                        {a.ratings > 0 && <span className="ml-1 text-xs text-slate-400">({a.ratings})</span>}
                      </Num>
                      <Num last>{a.active}</Num>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Backlog ageing" description={report.ageing.medianDays === null ? 'Age of active tickets in this report' : `Median age ${formatDays(report.ageing.medianDays)} across ${kpis.backlog} active tickets`}>
          {kpis.backlog === 0 ? (
            emptyBlock(empty ? undefined : 'No active tickets — the backlog is clear for these filters.')
          ) : (
            <>
              <BarList label="Active tickets by age" unit="active tickets" items={report.ageing.slices.map((s) => ({ ...s, text: s.label }))} />
              {report.ageing.oldest && (
                <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  Oldest:{' '}
                  <Link to={`/tickets/${report.ageing.oldest.id}`} className="font-medium text-blue-600 hover:text-blue-700">
                    {report.ageing.oldest.id}
                  </Link>{' '}
                  {report.ageing.oldest.subject}
                </p>
              )}
            </>
          )}
        </Card>

        <Card className="xl:col-span-2" title="Workload distribution" description="Active tickets in this report by current assignee, against each agent's capacity">
          {kpis.backlog === 0 && report.workload.every((w) => w.active === 0) ? (
            emptyBlock(empty ? undefined : 'No active tickets to distribute.')
          ) : (
            <ul className="divide-y divide-slate-100" aria-label="Workload distribution">
              {report.workload.map((w) => (
                <li key={w.id ?? 'unassigned'} className="grid grid-cols-[minmax(0,9rem)_1fr_3rem] items-center gap-4 py-2.5 text-sm">
                  {w.id ? (
                    <Link to={`/agents/${w.id}`} className="truncate font-medium text-slate-800 hover:text-blue-700">{w.name}</Link>
                  ) : (
                    <span className="truncate font-medium italic text-slate-500">Unassigned</span>
                  )}
                  {w.capacity !== null ? (
                    <WorkloadMeter active={w.active} capacity={w.capacity} name={w.name} showLabel={false} />
                  ) : (
                    <span className="text-xs text-slate-500">{w.active} waiting for an agent</span>
                  )}
                  <span className="text-right text-xs tabular-nums text-slate-500" title="Share of active tickets in this report">{formatPercent(w.share)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}

function Num({ children, last }: { children: ReactNode; last?: boolean }) {
  return <td className={`${last ? 'px-5' : 'px-3'} py-2.5 text-right tabular-nums`}>{children}</td>
}
