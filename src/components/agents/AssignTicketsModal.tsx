import { useMemo, useState } from 'react'
import { isActive } from '../../lib/metrics'
import { sortTickets } from '../../lib/tickets'
import { useAppStore } from '../../store/useAppStore'
import { useLookups } from '../../store/useLookups'
import type { Agent } from '../../types'
import { PriorityBadge, StatusBadge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'

interface AssignTicketsModalProps {
  open: boolean
  agent: Agent
  onClose: () => void
  onAssigned: (count: number) => void
}

export function AssignTicketsModal(props: AssignTicketsModalProps) {
  return props.open ? <AssignTicketsDialog {...props} /> : null
}

/** Pick active tickets (unassigned first, then other agents') to give to this agent. */
function AssignTicketsDialog({ agent, onClose, onAssigned }: AssignTicketsModalProps) {
  const { data, assignTickets } = useAppStore()
  const { customerById, agentById } = useLookups()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [scope, setScope] = useState<'unassigned' | 'all'>('unassigned')

  const candidates = useMemo(() => {
    const pool = data.tickets.filter((t) => isActive(t) && t.assigneeId !== agent.id && (scope === 'all' || !t.assigneeId))
    return sortTickets(pool, 'priority', 'desc')
  }, [data.tickets, agent.id, scope])

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const submit = () => {
    const ids = [...selected].filter((id) => candidates.some((t) => t.id === id))
    if (!ids.length) return
    assignTickets(ids, agent.id)
    onAssigned(ids.length)
    onClose()
  }

  const count = [...selected].filter((id) => candidates.some((t) => t.id === id)).length

  return (
    <Modal
      open
      onClose={onClose}
      title={`Assign tickets to ${agent.name}`}
      description="Active tickets only. Each assignment is recorded in the ticket's activity timeline."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={count === 0}>
            {count ? `Assign ${count} ${count === 1 ? 'ticket' : 'tickets'}` : 'Select tickets'}
          </Button>
        </>
      }
    >
      <div className="mb-3 inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="Tickets to show">
        {(['unassigned', 'all'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setScope(s)}
            aria-pressed={scope === s}
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${scope === s ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
          >
            {s === 'unassigned' ? 'Unassigned' : 'All active (reassign)'}
          </button>
        ))}
      </div>

      {candidates.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
          {scope === 'unassigned' ? 'There are no unassigned active tickets. Switch to “All active” to reassign tickets from other agents.' : 'No other active tickets to assign.'}
        </p>
      ) : (
        <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
          {candidates.map((t) => {
            const current = t.assigneeId ? agentById.get(t.assigneeId) : undefined
            return (
              <li key={t.id}>
                <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-slate-50">
                  <input type="checkbox" className="mt-1 size-4 rounded border-slate-300 accent-blue-600" checked={selected.has(t.id)} onChange={() => toggle(t.id)} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">{t.subject}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span className="font-mono">{t.id}</span>
                      <span>{customerById.get(t.customerId)?.name}</span>
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                      <span>{current ? `Currently ${current.name}` : 'Unassigned'}</span>
                    </span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      )}
    </Modal>
  )
}
