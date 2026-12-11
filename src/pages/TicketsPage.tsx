import { Inbox, Plus, SearchX } from 'lucide-react'
import { useMemo } from 'react'
import { useUrlQuery } from '../hooks/useUrlQuery'
import { useLayout } from '../components/layout/layoutContext'
import { PageHeader } from '../components/layout/PageHeader'
import { Pagination } from '../components/ui/Pagination'
import { StatusTabs } from '../components/tickets/StatusTabs'
import { TicketFilters } from '../components/tickets/TicketFilters'
import { TicketList } from '../components/tickets/TicketList'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { toggleSort } from '../lib/collection'
import { downloadCsv } from '../lib/csv'
import { countByStatus } from '../lib/metrics'
import {
  DEFAULT_QUERY,
  SORT_OPTIONS,
  filterTickets,
  hasActiveFilters,
  paginate,
  parseQuery,
  serializeQuery,
  sortTickets,
  ticketsToCsv,
  type SortKey,
} from '../lib/tickets'
import { useAppStore } from '../store/useAppStore'
import { useLookups } from '../store/useLookups'

export function TicketsPage() {
  const { data } = useAppStore()
  const lookups = useLookups()
  const { openCreateTicket, notify } = useLayout()
  const { query, setQuery, replaceQuery } = useUrlQuery(parseQuery, serializeQuery)

  const withoutStatus = useMemo(() => filterTickets(data.tickets, query, lookups, false), [data.tickets, query, lookups])
  const statusCounts = useMemo(() => countByStatus(withoutStatus), [withoutStatus])
  const filtered = useMemo(
    () => sortTickets(query.status === 'all' ? withoutStatus : withoutStatus.filter((t) => t.status === query.status), query.sort, query.dir),
    [withoutStatus, query.status, query.sort, query.dir],
  )
  const page = paginate(filtered, query.page, query.size)

  const handleSort = (key: SortKey) => setQuery(toggleSort(query, key, SORT_OPTIONS))

  const handleExport = () => {
    const stamp = new Date().toISOString().slice(0, 10)
    downloadCsv(`supportdesk-tickets-${stamp}.csv`, ticketsToCsv(filtered, lookups))
    notify(`Exported ${filtered.length} ${filtered.length === 1 ? 'ticket' : 'tickets'} to CSV.`)
  }

  const clearFilters = () => replaceQuery({ ...DEFAULT_QUERY, sort: query.sort, dir: query.dir, size: query.size })
  const filtersActive = hasActiveFilters(query)

  return (
    <>
      <PageHeader
        title="Tickets"
        description="Search, filter and manage every support request"
        breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Tickets' }]}
        actions={
          <Button variant="primary" onClick={openCreateTicket}>
            <Plus className="size-4" /> Create ticket
          </Button>
        }
      />

      <Card bodyClassName="">
        <StatusTabs value={query.status} counts={statusCounts} onChange={(status) => setQuery({ status })} />
        <TicketFilters
          query={query}
          agents={data.agents}
          onChange={setQuery}
          onClear={clearFilters}
          canClear={filtersActive}
          onExport={handleExport}
          exportCount={filtered.length}
        />

        {data.tickets.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No tickets yet"
            description="Create the first ticket to start tracking customer requests."
            action={<Button variant="primary" onClick={openCreateTicket}><Plus className="size-4" /> Create ticket</Button>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No tickets match these filters"
            description="Try a different search term or remove some filters."
            action={filtersActive ? <Button onClick={clearFilters}>Clear filters</Button> : undefined}
          />
        ) : (
          <>
            <TicketList tickets={page.items} sort={query.sort} dir={query.dir} onSort={handleSort} />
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
    </>
  )
}
