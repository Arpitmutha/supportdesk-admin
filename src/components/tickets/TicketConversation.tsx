import { Info, NotebookPen } from 'lucide-react'
import { useState } from 'react'
import { CHANNELS } from '../../lib/constants'
import { formatDateTime, formatRelative } from '../../lib/format'
import type { Customer, Ticket, TicketMessage } from '../../types'
import { Avatar } from '../ui/Avatar'

type View = 'all' | 'conversation' | 'notes'

const KIND_LABEL: Record<TicketMessage['kind'], { label: string; className: string }> = {
  customer: { label: 'Customer', className: 'bg-slate-100 text-slate-600' },
  reply: { label: 'Support reply', className: 'bg-blue-50 text-blue-700' },
  note: { label: 'Internal note', className: 'bg-amber-100 text-amber-800' },
}

interface Entry {
  key: string
  kind: TicketMessage['kind']
  author: string
  body: string
  createdAt: string
  isOriginal?: boolean
}

export function TicketConversation({ ticket, customer, messages }: { ticket: Ticket; customer?: Customer; messages: TicketMessage[] }) {
  const [view, setView] = useState<View>('all')
  const channel = CHANNELS.find((c) => c.value === ticket.channel)?.label ?? ticket.channel

  const entries: Entry[] = [
    { key: 'original', kind: 'customer', author: customer?.name ?? 'Customer', body: ticket.description, createdAt: ticket.createdAt, isOriginal: true },
    ...[...messages].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((m) => ({ key: m.id, ...m })),
  ]
  const noteCount = messages.filter((m) => m.kind === 'note').length
  const visible = entries.filter((e) => (view === 'all' ? true : view === 'notes' ? e.kind === 'note' : e.kind !== 'note'))

  const tabs: { key: View; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: entries.length },
    { key: 'conversation', label: 'Conversation', count: entries.length - noteCount },
    { key: 'notes', label: 'Internal notes', count: noteCount },
  ]

  return (
    <section className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
        <h2 className="text-sm font-semibold text-slate-900">Conversation history</h2>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="Show">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setView(t.key)}
              aria-pressed={view === t.key}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${view === t.key ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {t.label} <span className="tabular-nums text-slate-400">{t.count}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="flex items-start gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs text-slate-500">
        <Info className="mt-px size-3.5 shrink-0" />
        <p>Demo prototype: customer messages are fictional sample data, and support replies are saved only as local records — no email or message is sent.</p>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-10 text-center">
          <NotebookPen className="size-5 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No internal notes yet. Add one below to share context with the team.</p>
        </div>
      ) : (
        <ol className="divide-y divide-slate-100">
          {visible.map((e) => (
            <li key={e.key} className={`flex gap-3 px-5 py-4 ${e.kind === 'note' ? 'bg-amber-50/60' : ''}`}>
              <Avatar name={e.author} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-sm font-medium text-slate-900">{e.author}</span>
                  <span className={`rounded px-1.5 py-px text-[11px] font-medium ${KIND_LABEL[e.kind].className}`}>
                    {e.isOriginal ? `Original request · ${channel}` : KIND_LABEL[e.kind].label}
                  </span>
                  {e.kind === 'reply' && <span className="text-[11px] text-slate-400">Local demo record · not sent</span>}
                  <span className="ml-auto text-xs text-slate-400" title={formatDateTime(e.createdAt)}>{formatRelative(e.createdAt)}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{e.body}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
