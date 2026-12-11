import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAppStore } from '../../store/useAppStore'
import { usePreferences } from '../../store/usePreferences'
import { TicketFormModal } from '../tickets/TicketFormModal'
import { PageSkeleton } from '../ui/Skeleton'
import { Toast, type ToastMessage } from '../ui/Toast'
import type { LayoutContext } from './layoutContext'
import { findNavItem } from './navigation'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppLayout() {
  const { prefs, setSidebarCollapsed } = usePreferences()
  const collapsed = prefs.sidebarCollapsed
  const [mobileOpen, setMobileOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const { pathname } = useLocation()
  const { data } = useAppStore()

  useEffect(() => {
    const item = findNavItem(pathname)
    const [, section, rawId] = pathname.match(/^\/(tickets|customers|agents)\/([^/]+)/) ?? []
    const id = rawId ? decodeURIComponent(rawId) : ''
    const record =
      section === 'customers' ? data.customers.find((c) => c.id === id)?.name : section === 'agents' ? data.agents.find((a) => a.id === id)?.name : undefined
    const label = id ? (record ?? id) : item ? item.label : 'Not found'
    document.title = `${label} · SupportDesk (Demo)`
  }, [pathname, data.customers, data.agents])

  const openCreateTicket = useCallback(() => setCreateOpen(true), [])
  const closeCreateTicket = useCallback(() => setCreateOpen(false), [])
  const dismissToast = useCallback(() => setToast(null), [])
  const notify = useCallback<LayoutContext['notify']>((text, action) => setToast({ id: Date.now(), text, action }), [])
  const outletContext = useMemo<LayoutContext>(() => ({ openCreateTicket, notify }), [openCreateTicket, notify])

  return (
    <div className="min-h-screen">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapsed={() => setSidebarCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className={`flex min-h-screen min-w-0 flex-col transition-[padding] duration-200 ${collapsed ? 'lg:pl-[68px]' : 'lg:pl-60'}`}>
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} onCreateTicket={openCreateTicket} />
        {/* data-route is the path actually on screen; it lags location while a page chunk loads */}
        <main data-route={pathname} className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {/* Pages load as separate chunks; the shell stays interactive meanwhile */}
          <Suspense fallback={<PageSkeleton />}>
            <Outlet context={outletContext} />
          </Suspense>
        </main>
        <footer className="border-t border-slate-200 px-4 py-4 text-center text-xs text-slate-400 sm:px-6">
          SupportDesk · Demo prototype for an internship project. All data is fictional and stored locally in your browser.
        </footer>
      </div>
      <TicketFormModal
        open={createOpen}
        onClose={closeCreateTicket}
        onSaved={(t) => notify(`${t.id} created.`, { label: 'View ticket', to: `/tickets/${t.id}` })}
      />
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}
