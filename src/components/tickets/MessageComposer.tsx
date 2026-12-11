import { Lock, MessageSquare } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '../ui/Button'
import { inputClass } from '../ui/formStyles'

const MAX_LENGTH = 5000

interface MessageComposerProps {
  customerName: string
  onSubmit: (kind: 'reply' | 'note', body: string) => void
}

export function MessageComposer({ customerName, onSubmit }: MessageComposerProps) {
  const [kind, setKind] = useState<'reply' | 'note'>('reply')
  const [body, setBody] = useState('')
  const [error, setError] = useState<string | null>(null)
  const isNote = kind === 'note'

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    const text = body.trim()
    if (text.length < 2) {
      setError(isNote ? 'Write a note before saving.' : 'Write a reply before saving.')
      return
    }
    onSubmit(kind, text)
    setBody('')
    setError(null)
  }

  const tab = (value: 'reply' | 'note', label: string, Icon: typeof Lock) => (
    <button
      type="button"
      role="tab"
      aria-selected={kind === value}
      onClick={() => {
        setKind(value)
        setError(null)
      }}
      className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium ${
        kind === value ? (value === 'note' ? 'border-amber-500 text-amber-800' : 'border-blue-600 text-blue-700') : 'border-transparent text-slate-500 hover:text-slate-800'
      }`}
    >
      <Icon className="size-4" /> {label}
    </button>
  )

  return (
    <form onSubmit={submit} className={`min-w-0 rounded-xl border bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${isNote ? 'border-amber-200' : 'border-slate-200'}`}>
      <div role="tablist" aria-label="Message type" className="flex gap-1 border-b border-slate-100 px-3">
        {tab('reply', 'Reply', MessageSquare)}
        {tab('note', 'Internal note', Lock)}
      </div>
      <div className="p-4">
        <label htmlFor="composer-body" className="sr-only">{isNote ? 'Internal note' : `Reply to ${customerName}`}</label>
        <textarea
          id="composer-body"
          rows={4}
          maxLength={MAX_LENGTH}
          value={body}
          onChange={(e) => {
            setBody(e.target.value)
            if (error) setError(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit()
          }}
          placeholder={isNote ? 'Add context for the support team…' : `Write a reply to ${customerName}…`}
          aria-invalid={!!error}
          aria-describedby="composer-hint"
          className={`${inputClass} mt-0 resize-y ${isNote ? 'bg-amber-50/40' : ''}`}
        />
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p id="composer-hint" className="text-xs text-slate-500">
            {isNote
              ? 'Internal notes are visible to the support team only.'
              : 'Saved as a local demo record — nothing is emailed to the customer.'}{' '}
            <span className="hidden text-slate-400 sm:inline">Ctrl + Enter to save.</span>
          </p>
          <Button type="submit" variant={isNote ? 'secondary' : 'primary'}>
            {isNote ? 'Add internal note' : 'Save reply'}
          </Button>
        </div>
      </div>
    </form>
  )
}
