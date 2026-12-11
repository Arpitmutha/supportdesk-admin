import { Headset, Search, Ticket, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAppStore } from '../../store/useAppStore'
import { AvailabilityBadge, PlanBadge, StatusBadge } from '../ui/Badge'

const MAX_PER_GROUP = 5
const resultRowClass = 'flex items-center gap-3 px-4 py-2 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none'

/**
 * Searches tickets, customers and agents in the local data store.
 * Every result opens its record; Enter searches the ticket list.
 */
export function GlobalSearch() {
  const { data } = useAppStore()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const close = () => {
    setOpen(false)
    setQuery('')
    inputRef.current?.blur()
  }

  // Ctrl/⌘ + K focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      }
    }
    const onClick = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return null
    const has = (...fields: string[]) => fields.some((f) => f.toLowerCase().includes(q))
    const customerName = new Map(data.customers.map((c) => [c.id, c.name]))
    const tickets = data.tickets.filter((t) => has(t.id, t.subject, customerName.get(t.customerId) ?? '', t.category))
    const customers = data.customers.filter((c) => has(c.id, c.name, c.company, c.email))
    const agents = data.agents.filter((a) => has(a.id, a.name, a.team, a.email))
    return { tickets, customers, agents, customerName, total: tickets.length + customers.length + agents.length }
  }, [query, data])

  return (
    <div ref={wrapperRef} className="relative min-w-0 max-w-md flex-1">
      <label htmlFor="global-search" className="sr-only">Search tickets, customers and agents</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <input
        id="global-search"
        ref={inputRef}
        type="search"
        autoComplete="off"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false)
            inputRef.current?.blur()
          } else if (e.key === 'Enter' && query.trim()) {
            navigate(`/tickets?q=${encodeURIComponent(query.trim())}`)
            close()
          }
        }}
        placeholder="Search tickets, customers, agents…"
        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-14 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-100"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-px text-[10px] font-medium text-slate-400 sm:block">
        Ctrl K
      </kbd>

      {open && results && (
        <div className="absolute left-0 right-0 top-11 z-40 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg sm:min-w-[26rem]">
          {results.total === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">No matches for “{query.trim()}”</p>
          ) : (
            <>
              {results.tickets.length > 0 && (
                <ResultGroup title="Tickets" icon={Ticket} count={results.tickets.length}>
                  {results.tickets.slice(0, MAX_PER_GROUP).map((t) => (
                    <li key={t.id}>
                      <Link to={`/tickets/${t.id}`} onClick={close} className={resultRowClass}>
                        <span className="w-[70px] shrink-0 font-mono text-xs text-slate-500">{t.id}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-slate-800">{t.subject}</span>
                          <span className="block truncate text-xs text-slate-500">{results.customerName.get(t.customerId)}</span>
                        </span>
                        <StatusBadge status={t.status} />
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      to={`/tickets?q=${encodeURIComponent(query.trim())}`}
                      onClick={close}
                      className="block px-4 py-2 text-xs font-medium text-blue-600 hover:bg-slate-50"
                    >
                      View all {results.tickets.length} matching {results.tickets.length === 1 ? 'ticket' : 'tickets'} →
                    </Link>
                  </li>
                </ResultGroup>
              )}
              {results.customers.length > 0 && (
                <ResultGroup title="Customers" icon={Users} count={results.customers.length}>
                  {results.customers.slice(0, MAX_PER_GROUP).map((c) => (
                    <li key={c.id}>
                      <Link to={`/customers/${c.id}`} onClick={close} className={resultRowClass}>
                        <span className="w-[70px] shrink-0 font-mono text-xs text-slate-500">{c.id}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-slate-800">{c.name}</span>
                          <span className="block truncate text-xs text-slate-500">{c.company} · {c.email}</span>
                        </span>
                        <PlanBadge plan={c.plan} />
                      </Link>
                    </li>
                  ))}
                  {results.customers.length > MAX_PER_GROUP && (
                    <li>
                      <Link to={`/customers?q=${encodeURIComponent(query.trim())}`} onClick={close} className="block px-4 py-2 text-xs font-medium text-blue-600 hover:bg-slate-50">
                        View all {results.customers.length} matching customers →
                      </Link>
                    </li>
                  )}
                </ResultGroup>
              )}
              {results.agents.length > 0 && (
                <ResultGroup title="Support agents" icon={Headset} count={results.agents.length}>
                  {results.agents.slice(0, MAX_PER_GROUP).map((a) => (
                    <li key={a.id}>
                      <Link to={`/agents/${a.id}`} onClick={close} className={resultRowClass}>
                        <span className="w-[70px] shrink-0 font-mono text-xs text-slate-500">{a.id}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-slate-800">{a.name}</span>
                          <span className="block truncate text-xs text-slate-500">{a.team}</span>
                        </span>
                        <AvailabilityBadge availability={a.availability} />
                      </Link>
                    </li>
                  ))}
                </ResultGroup>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

function ResultGroup({ title, icon: Icon, count, children }: { title: string; icon: typeof Ticket; count: number; children: React.ReactNode }) {
  return (
    <div className="border-b border-slate-100 py-1.5 last:border-0">
      <p className="flex items-center gap-1.5 px-4 py-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
        <Icon className="size-3.5" /> {title}
        <span className="ml-auto normal-case tracking-normal">{count > MAX_PER_GROUP ? `${MAX_PER_GROUP} of ${count}` : count}</span>
      </p>
      <ul>{children}</ul>
    </div>
  )
}
