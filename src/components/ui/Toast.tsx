import { CircleCheck, X } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'

export interface ToastMessage {
  id: number
  text: string
  action?: { label: string; to: string }
}

export function Toast({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(onDismiss, 5000)
    return () => window.clearTimeout(t)
  }, [toast, onDismiss])

  if (!toast) return null
  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg sm:left-auto sm:right-6 sm:translate-x-0"
    >
      <CircleCheck className="size-5 shrink-0 text-emerald-600" />
      <p className="flex-1 text-sm text-slate-700">{toast.text}</p>
      {toast.action && (
        <Link to={toast.action.to} onClick={onDismiss} className="shrink-0 text-sm font-medium text-blue-600 hover:text-blue-700">
          {toast.action.label}
        </Link>
      )}
      <button onClick={onDismiss} className="rounded p-0.5 text-slate-400 hover:text-slate-600" aria-label="Dismiss notification">
        <X className="size-4" />
      </button>
    </div>
  )
}
