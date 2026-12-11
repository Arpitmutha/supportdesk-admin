import { Bell, BellOff } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDateTime, formatRelative } from '../../lib/format'
import { notificationsFor, unreadCount } from '../../lib/notifications'
import { useAppStore } from '../../store/useAppStore'
import { useLookups } from '../../store/useLookups'
import { usePreferences } from '../../store/usePreferences'

const MAX_SHOWN = 12

/**
 * In-app notifications built from the activity log and filtered by the notification preferences.
 * They exist only inside this browser tab — nothing is emailed or pushed.
 */
export function NotificationBell() {
  const { data } = useAppStore()
  const { ticketIds } = useLookups()
  const { prefs, markNotificationsRead } = usePreferences()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const items = useMemo(() => notificationsFor(data.activities, prefs.notifications), [data.activities, prefs.notifications])
  const unread = unreadCount(items, prefs.notificationsReadAt)
  const anyEnabled = Object.values(prefs.notifications).some(Boolean)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      >
        {anyEnabled ? <Bell className="size-5" /> : <BellOff className="size-5" />}
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-none text-on-accent" data-testid="unread-count">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div role="dialog" aria-label="Notifications" className="absolute right-0 top-12 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
            <p className="text-sm font-semibold text-slate-900">Notifications</p>
            {unread > 0 && (
              <button onClick={markNotificationsRead} className="text-xs font-medium text-blue-600 hover:text-blue-700">
                Mark all as read
              </button>
            )}
          </div>
          {!anyEnabled ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">All in-app notifications are turned off.</p>
          ) : items.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">No notifications yet.</p>
          ) : (
            <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
              {items.slice(0, MAX_SHOWN).map((a) => {
                const isUnread = a.createdAt > prefs.notificationsReadAt
                const body = (
                  <>
                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${isUnread ? 'bg-blue-500' : 'bg-transparent'}`} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-slate-700">
                        <span className="font-medium text-slate-900">{a.actor}</span> {a.message}
                      </span>
                      <span className="block text-xs text-slate-500" title={formatDateTime(a.createdAt)}>
                        {formatRelative(a.createdAt)}
                        {isUnread && <span className="sr-only"> (unread)</span>}
                      </span>
                    </span>
                  </>
                )
                return (
                  <li key={a.id}>
                    {ticketIds.has(a.ticketId) ? (
                      <Link to={`/tickets/${a.ticketId}`} onClick={() => setOpen(false)} className="flex gap-2.5 px-4 py-2.5 hover:bg-slate-50">
                        {body}
                      </Link>
                    ) : (
                      <div className="flex gap-2.5 px-4 py-2.5">{body}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          <p className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] leading-relaxed text-slate-500">
            In-app only — no emails or push notifications are sent.{' '}
            <Link to="/settings?section=notifications" onClick={() => setOpen(false)} className="font-medium text-blue-600 hover:text-blue-700">
              Preferences
            </Link>
          </p>
        </div>
      )}
    </div>
  )
}
