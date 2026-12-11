import { Download, FilterX } from 'lucide-react'
import { CATEGORIES, PRIORITIES, PRIORITY_META } from '../../lib/constants'
import { SORT_OPTIONS, UNASSIGNED, type SortKey, type TicketQuery } from '../../lib/tickets'
import type { Agent } from '../../types'
import { Button } from '../ui/Button'
import { DebouncedSearchInput } from '../ui/DebouncedSearchInput'
import { compactSelectClass } from '../ui/formStyles'

interface TicketFiltersProps {
  query: TicketQuery
  agents: Agent[]
  onChange: (patch: Partial<TicketQuery>) => void
  onClear: () => void
  canClear: boolean
  onExport: () => void
  exportCount: number
}

export function TicketFilters({ query, agents, onChange, onClear, canClear, onExport, exportCount }: TicketFiltersProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 p-4 xl:flex-row xl:items-center">
      <DebouncedSearchInput
        id="ticket-search"
        label="Search tickets"
        value={query.q}
        onChange={(q) => onChange({ q })}
        placeholder="Search ID, subject or customer…"
        className="min-w-0 xl:w-72"
      />

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <label className="sr-only" htmlFor="filter-priority">Priority</label>
        <select id="filter-priority" className={compactSelectClass} value={query.priority} onChange={(e) => onChange({ priority: e.target.value as TicketQuery['priority'] })}>
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{PRIORITY_META[p].label}</option>
          ))}
        </select>

        <label className="sr-only" htmlFor="filter-category">Category</label>
        <select id="filter-category" className={compactSelectClass} value={query.category} onChange={(e) => onChange({ category: e.target.value as TicketQuery['category'] })}>
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <label className="sr-only" htmlFor="filter-assignee">Assigned agent</label>
        <select id="filter-assignee" className={compactSelectClass} value={query.assignee} onChange={(e) => onChange({ assignee: e.target.value })}>
          <option value="all">All agents</option>
          <option value={UNASSIGNED}>Unassigned</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>

        {/* Column headers sort on desktop; this select covers the card layout */}
        <label className="sr-only" htmlFor="sort-tickets">Sort by</label>
        <select
          id="sort-tickets"
          className={`${compactSelectClass} md:hidden`}
          value={`${query.sort}:${query.dir}`}
          onChange={(e) => {
            const [sort, dir] = e.target.value.split(':') as [SortKey, TicketQuery['dir']]
            onChange({ sort, dir })
          }}
        >
          {SORT_OPTIONS.flatMap((o) => [
            <option key={`${o.key}:desc`} value={`${o.key}:desc`}>{o.label} ↓</option>,
            <option key={`${o.key}:asc`} value={`${o.key}:asc`}>{o.label} ↑</option>,
          ])}
        </select>

        {canClear && (
          <Button variant="ghost" onClick={onClear} className="col-span-2 sm:col-span-1">
            <FilterX className="size-4" /> Clear filters
          </Button>
        )}
      </div>

      <Button onClick={onExport} disabled={exportCount === 0} className="xl:ml-auto" title={exportCount === 0 ? 'No tickets to export' : undefined}>
        <Download className="size-4" /> Export CSV
        <span className="rounded bg-slate-100 px-1.5 text-xs tabular-nums text-slate-600">{exportCount}</span>
      </Button>
    </div>
  )
}
