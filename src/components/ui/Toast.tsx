import { CircleCheck, X } from 'lucide-react'
import { useEffect } from 'react'

export function Toast({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!message) return
    const t = window.setTimeout(onDismiss, 4000)
    return () => window.clearTimeout(t)
  }, [message, onDismiss])

  if (!message) return null
  return (
    <div role="status" className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg sm:left-auto sm:right-6 sm:translate-x-0">
      <CircleCheck className="size-5 shrink-0 text-emerald-600" />
      <p className="flex-1 text-sm text-slate-700">{message}</p>
      <button onClick={onDismiss} className="rounded p-0.5 text-slate-400 hover:text-slate-600" aria-label="Dismiss notification">
        <X className="size-4" />
      </button>
    </div>
  )
}
