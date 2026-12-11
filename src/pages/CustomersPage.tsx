import { Download, FilterX, SearchX, UserPlus, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CustomerFormModal } from '../components/customers/CustomerFormModal'
import { useLayout } from '../components/layout/layoutContext'
import { PageHeader } from '../components/layout/PageHeader'
import { Avatar } from '../components/ui/Avatar'
import { PlanBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DebouncedSearchInput } from '../components/ui/DebouncedSearchInput'
import { EmptyState } from '../components/ui/EmptyState'
import { compactSelectClass } from '../components/ui/formStyles'
import { MetricStrip } from '../components/ui/MetricStrip'
import { Pagination } from '../components/ui/Pagination'
import { SortHeader } from '../components/ui/SortHeader'
import { useUrlQuery } from '../hooks/useUrlQuery'
import { paginate, toggleSort } from '../lib/collection'
import { PLANS } from '../lib/constants'
import { downloadCsv } from '../lib/csv'
import {
  ACTIVITY_OPTIONS,
  CUSTOMER_SORTS,
  DEFAULT_CUSTOMER_QUERY,
  customerFiltersActive,
  customersToCsv,
  filterCustomers,
  parseCustomerQuery,
  serializeCustomerQuery,
  sortCustomers,
  type CustomerActivity,
  type CustomerQuery,
  type CustomerSortKey,
} from '../lib/customers'
import { formatDate } from '../lib/format'
import { EMPTY_CUSTOMER_SUMMARY, customerSummaries } from '../lib/metrics'
import { useAppStore } from '../store/useAppStore'

export function CustomersPage() {
  const { data } = useAppStore()
  const { notify } = useLayout()
  const navigate = useNavigate()
  const { search } = useLocation()
  const [addOpen, setAddOpen] = useState(false)
  const { query, setQuery, replaceQuery } = useUrlQuery(parseCustomerQuery, serializeCustomerQuery)

  const summaries = useMemo(() => customerSummaries(data.tickets), [data.tickets])
  const totals = useMemo(() => {
    let active = 0
    let resolved = 0
    for (const c of data.customers) {
      const s = summaries.get(c.id)
      if (s?.active) active++
      if (s?.resolved) resolved++
    }
    return { total: data.customers.length, active, resolved }
  }, [data.customers, summaries])

  const filtered = useMemo(() => sortCustomers(filterCustomers(data.customers, query, summaries), query.sort, query.dir, summaries), [data.customers, query, summaries])
  const page = paginate(filtered, query.page, query.size)
  const filtersActive = customerFiltersActive(query)
  const clearFilters = () => replaceQuery({ ...DEFAULT_CUSTOMER_QUERY, sort: query.sort, dir: query.dir, size: query.size })
  const sortProps = { sort: query.sort, dir: query.dir, onSort: (key: CustomerSortKey) => setQuery(toggleSort(query, key, CUSTOMER_SORTS)) }
  const linkState = { listSearch: search }

  const handleExport = () => {
    downloadCsv(`supportdesk-customers-${new Date().toISOString().slice(0, 10)}.csv`, customersToCsv(filtered, summaries))
    notify(`Exported ${filtered.length} ${filtered.length === 1 ? 'customer' : 'customers'} to CSV.`)
  }

  return (
    <>
      <PageHeader
        title="Customers"
        description="Customer directory with plans and support history"
        breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Customers' }]}
        actions={
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <UserPlus className="size-4" /> Add customer
          </Button>
        }
      />

      <MetricStrip
        className="mb-6"
        metrics={[
          { label: 'Total customers', value: totals.total },
          { label: 'With active tickets', value: totals.active, hint: 'Open or in progress' },
          { label: 'With resolved tickets', value: totals.resolved, hint: 'Resolved or closed' },
        ]}
      />

      <Card bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 xl:flex-row xl:items-center">
          <DebouncedSearchInput
            id="customer-search"
            label="Search customers"
            value={query.q}
            onChange={(q) => setQuery({ q })}
            placeholder="Search name, email, ID or company…"
            className="min-w-0 xl:w-80"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <label className="sr-only" htmlFor="filter-plan">Plan</label>
            <select id="filter-plan" className={compactSelectClass} value={query.plan} onChange={(e) => setQuery({ plan: e.target.value as CustomerQuery['plan'] })}>
              <option value="all">All plans</option>
              {PLANS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="filter-activity">Support activity</label>
            <select id="filter-activity" className={compactSelectClass} value={query.activity} onChange={(e) => setQuery({ activity: e.target.value as CustomerActivity })}>
              {ACTIVITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="sort-customers">Sort by</label>
            <select
              id="sort-customers"
              className={`${compactSelectClass} lg:hidden`}
              value={`${query.sort}:${query.dir}`}
              onChange={(e) => {
                const [sort, dir] = e.target.value.split(':') as [CustomerSortKey, CustomerQuery['dir']]
                setQuery({ sort, dir })
              }}
            >
              {CUSTOMER_SORTS.flatMap((o) => [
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
          <Button onClick={handleExport} disabled={filtered.length === 0} className="xl:ml-auto" title={filtered.length === 0 ? 'No customers to export' : undefined}>
            <Download className="size-4" /> Export CSV
            <span className="rounded bg-slate-100 px-1.5 text-xs tabular-nums text-slate-600">{filtered.length}</span>
          </Button>
        </div>

        {data.customers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers yet"
            description="Add your first customer to start logging their support requests."
            action={<Button variant="primary" onClick={() => setAddOpen(true)}><UserPlus className="size-4" /> Add customer</Button>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState icon={SearchX} title="No customers match these filters" description="Try a different search term or remove some filters." action={<Button onClick={clearFilters}>Clear filters</Button>} />
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[900px] table-fixed text-left text-sm">
                <colgroup>
                  <col className="w-[22%]" />
                  <col className="w-[18%]" />
                  <col />
                  <col className="w-28" />
                  <col className="w-20" />
                  <col className="w-20" />
                  <col className="w-32" />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-xs text-slate-500">
                    <SortHeader label="Customer" sortKey="name" {...sortProps} className="pl-4" />
                    <SortHeader label="Company" sortKey="company" {...sortProps} />
                    <th scope="col" className="px-3 py-2.5 font-medium">Email</th>
                    <SortHeader label="Plan" sortKey="plan" {...sortProps} />
                    <SortHeader label="Tickets" sortKey="total" {...sortProps} align="right" />
                    <SortHeader label="Active" sortKey="active" {...sortProps} align="right" />
                    <SortHeader label="Registered" sortKey="registered" {...sortProps} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {page.items.map((c) => {
                    const s = summaries.get(c.id) ?? EMPTY_CUSTOMER_SUMMARY
                    return (
                      <tr
                        key={c.id}
                        className="cursor-pointer hover:bg-slate-50/80"
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest('a') || e.metaKey || e.ctrlKey) return
                          navigate(`/customers/${c.id}`, { state: linkState })
                        }}
                      >
                        <td className="px-3 py-2.5 pl-4">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={c.name} size="xs" />
                            <div className="min-w-0">
                              <Link to={`/customers/${c.id}`} state={linkState} className="block truncate font-medium text-slate-900 hover:text-blue-700">
                                {c.name}
                              </Link>
                              <span className="font-mono text-xs text-slate-500">{c.id}</span>
                            </div>
                          </div>
                        </td>
                        <td className="truncate px-3 py-2.5 text-slate-700">{c.company}</td>
                        <td className="truncate px-3 py-2.5 text-slate-600" title={c.email}>{c.email}</td>
                        <td className="px-3 py-2.5"><PlanBadge plan={c.plan} /></td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">{s.total}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          <span className={s.active ? 'font-semibold text-blue-700' : 'text-slate-400'}>{s.active}</span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-500">{formatDate(c.createdAt)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-slate-100 lg:hidden">
              {page.items.map((c) => {
                const s = summaries.get(c.id) ?? EMPTY_CUSTOMER_SUMMARY
                return (
                  <li key={c.id}>
                    <Link to={`/customers/${c.id}`} state={linkState} className="flex items-start gap-3 px-4 py-3.5 active:bg-slate-50">
                      <Avatar name={c.name} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate font-medium text-slate-900">{c.name}</p>
                          <PlanBadge plan={c.plan} />
                        </div>
                        <p className="truncate text-xs text-slate-500">{c.company} · {c.email}</p>
                        <p className="mt-1.5 text-xs text-slate-600">
                          {s.total} {s.total === 1 ? 'ticket' : 'tickets'} · <span className={s.active ? 'font-medium text-blue-700' : ''}>{s.active} active</span> · since {formatDate(c.createdAt)}
                        </p>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>

            <Pagination
              page={page.page}
              pageCount={page.pageCount}
              start={page.start}
              end={page.end}
              total={page.total}
              size={query.size}
              onPage={(p) => setQuery({ page: p })}
              onSize={(size) => setQuery({ size })}
            />
          </>
        )}
      </Card>

      <CustomerFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSaved={(c) => notify(`${c.name} added.`, { label: 'View profile', to: `/customers/${c.id}` })}
      />
    </>
  )
}
