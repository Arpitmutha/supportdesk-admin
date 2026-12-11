import { FilterX, Headset, SearchX, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AgentFormModal } from '../components/agents/AgentFormModal'
import { useLayout } from '../components/layout/layoutContext'
import { PageHeader } from '../components/layout/PageHeader'
import { Avatar } from '../components/ui/Avatar'
import { AvailabilityBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DebouncedSearchInput } from '../components/ui/DebouncedSearchInput'
import { EmptyState } from '../components/ui/EmptyState'
import { compactSelectClass } from '../components/ui/formStyles'
import { MetricStrip } from '../components/ui/MetricStrip'
import { SortHeader } from '../components/ui/SortHeader'
import { WorkloadMeter } from '../components/ui/WorkloadMeter'
import { useUrlQuery } from '../hooks/useUrlQuery'
import {
  AGENT_SORTS,
  DEFAULT_AGENT_QUERY,
  agentFiltersActive,
  filterAgents,
  isAtCapacity,
  isAvailable,
  parseAgentQuery,
  serializeAgentQuery,
  sortAgents,
  type AgentQuery,
  type AgentSortKey,
  type WorkloadFilter,
} from '../lib/agents'
import { toggleSort } from '../lib/collection'
import { AVAILABILITIES, AVAILABILITY_META, DEPARTMENTS } from '../lib/constants'
import { agentWorkload, unassignedActive } from '../lib/metrics'
import { useAppStore } from '../store/useAppStore'

export function AgentsPage() {
  const { data } = useAppStore()
  const { notify } = useLayout()
  const navigate = useNavigate()
  const { search } = useLocation()
  const [addOpen, setAddOpen] = useState(false)
  const { query, setQuery, replaceQuery } = useUrlQuery(parseAgentQuery, serializeAgentQuery)

  const rows = useMemo(() => agentWorkload(data.tickets, data.agents), [data.tickets, data.agents])
  const filtered = useMemo(() => sortAgents(filterAgents(rows, query), query.sort, query.dir), [rows, query])
  const unassigned = unassignedActive(data.tickets)
  const filtersActive = agentFiltersActive(query)
  const clearFilters = () => replaceQuery({ ...DEFAULT_AGENT_QUERY, sort: query.sort, dir: query.dir })
  const sortProps = { sort: query.sort, dir: query.dir, onSort: (key: AgentSortKey) => setQuery(toggleSort(query, key, AGENT_SORTS)) }
  const linkState = { listSearch: search }
  // Departments in use that are not in the standard list (older saved data) stay filterable.
  const departments = [...new Set([...DEPARTMENTS, ...data.agents.map((a) => a.team)])]

  return (
    <>
      <PageHeader
        title="Support Agents"
        description="Team roster, availability and workload against capacity"
        breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Support Agents' }]}
        actions={
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <UserPlus className="size-4" /> Add agent
          </Button>
        }
      />

      <MetricStrip
        className="mb-6"
        metrics={[
          { label: 'Total agents', value: rows.length },
          { label: 'Available', value: rows.filter(isAvailable).length, hint: 'Online with spare capacity' },
          { label: 'At capacity', value: rows.filter(isAtCapacity).length, hint: 'Active tickets ≥ capacity' },
          {
            label: 'Active tickets assigned',
            value: rows.reduce((sum, r) => sum + r.active, 0),
            hint: unassigned ? (
              <Link to="/tickets?assignee=unassigned" className="text-amber-700 hover:underline">
                {unassigned} more unassigned
              </Link>
            ) : (
              'None unassigned'
            ),
          },
        ]}
      />

      <Card bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 xl:flex-row xl:items-center">
          <DebouncedSearchInput
            id="agent-search"
            label="Search agents"
            value={query.q}
            onChange={(q) => setQuery({ q })}
            placeholder="Search name, email or ID…"
            className="min-w-0 xl:w-72"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <label className="sr-only" htmlFor="filter-department">Department</label>
            <select id="filter-department" className={compactSelectClass} value={query.department} onChange={(e) => setQuery({ department: e.target.value })}>
              <option value="all">All departments</option>
              {departments.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="filter-availability">Availability</label>
            <select id="filter-availability" className={compactSelectClass} value={query.availability} onChange={(e) => setQuery({ availability: e.target.value as AgentQuery['availability'] })}>
              <option value="all">Any availability</option>
              {AVAILABILITIES.map((a) => (
                <option key={a} value={a}>{AVAILABILITY_META[a].label}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="filter-workload">Workload</label>
            <select id="filter-workload" className={compactSelectClass} value={query.workload} onChange={(e) => setQuery({ workload: e.target.value as WorkloadFilter })}>
              <option value="all">Any workload</option>
              <option value="available">Available now</option>
              <option value="capacity">At capacity</option>
            </select>
            <label className="sr-only" htmlFor="sort-agents">Sort by</label>
            <select
              id="sort-agents"
              className={`${compactSelectClass} md:hidden`}
              value={`${query.sort}:${query.dir}`}
              onChange={(e) => {
                const [sort, dir] = e.target.value.split(':') as [AgentSortKey, AgentQuery['dir']]
                setQuery({ sort, dir })
              }}
            >
              {AGENT_SORTS.flatMap((o) => [
                <option key={`${o.key}:asc`} value={`${o.key}:asc`}>{o.label} ↑</option>,
                <option key={`${o.key}:desc`} value={`${o.key}:desc`}>{o.label} ↓</option>,
              ])}
            </select>
            {filtersActive && (
              <Button variant="ghost" onClick={clearFilters} className="col-span-2 sm:col-span-1">
                <FilterX className="size-4" /> Clear filters
              </Button>
            )}
          </div>
          <p className="text-sm text-slate-500 xl:ml-auto">
            {filtered.length} of {rows.length} agents
          </p>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={Headset}
            title="No support agents yet"
            description="Add an agent so tickets can be assigned."
            action={<Button variant="primary" onClick={() => setAddOpen(true)}><UserPlus className="size-4" /> Add agent</Button>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState icon={SearchX} title="No agents match these filters" action={<Button onClick={clearFilters}>Clear filters</Button>} />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] table-fixed text-left text-sm">
                <colgroup>
                  <col className="w-[26%]" />
                  <col className="w-[17%]" />
                  <col className="w-28" />
                  <col className="w-20" />
                  <col className="w-24" />
                  <col />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-xs text-slate-500">
                    <SortHeader label="Agent" sortKey="name" {...sortProps} className="pl-4" />
                    <th scope="col" className="px-3 py-2.5 font-medium">Department</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">Availability</th>
                    <SortHeader label="Active" sortKey="active" {...sortProps} align="right" />
                    <SortHeader label="Resolved" sortKey="resolved" {...sortProps} align="right" />
                    <SortHeader label="Workload vs capacity" sortKey="workload" {...sortProps} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((r) => (
                    <tr
                      key={r.agent.id}
                      className="cursor-pointer hover:bg-slate-50/80"
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('a') || e.metaKey || e.ctrlKey) return
                        navigate(`/agents/${r.agent.id}`, { state: linkState })
                      }}
                    >
                      <td className="px-3 py-2.5 pl-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={r.agent.name} />
                          <div className="min-w-0">
                            <Link to={`/agents/${r.agent.id}`} state={linkState} className="block truncate font-medium text-slate-900 hover:text-blue-700">
                              {r.agent.name}
                            </Link>
                            <span className="block truncate text-xs text-slate-500">{r.agent.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="truncate px-3 py-2.5 text-slate-700">{r.agent.team}</td>
                      <td className="px-3 py-2.5"><AvailabilityBadge availability={r.agent.availability} /></td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-medium text-slate-900">{r.active}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">{r.resolved}</td>
                      <td className="px-3 py-2.5 pr-5">
                        <WorkloadMeter active={r.active} capacity={r.agent.capacity} name={r.agent.name} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-slate-100 md:hidden">
              {filtered.map((r) => (
                <li key={r.agent.id}>
                  <Link to={`/agents/${r.agent.id}`} state={linkState} className="block px-4 py-3.5 active:bg-slate-50">
                    <div className="flex items-start gap-3">
                      <Avatar name={r.agent.name} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate font-medium text-slate-900">{r.agent.name}</p>
                          <AvailabilityBadge availability={r.agent.availability} />
                        </div>
                        <p className="truncate text-xs text-slate-500">{r.agent.team} · {r.resolved} resolved</p>
                      </div>
                    </div>
                    <div className="mt-2.5">
                      <WorkloadMeter active={r.active} capacity={r.agent.capacity} name={r.agent.name} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <AgentFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSaved={(a) => notify(`${a.name} added.`, { label: 'View profile', to: `/agents/${a.id}` })}
      />
    </>
  )
}
