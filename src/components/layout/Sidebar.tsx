import { FlaskConical, LifeBuoy, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from './navigation'

interface SidebarProps {
  collapsed: boolean
  onToggleCollapsed: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
        <LifeBuoy className="size-[18px]" strokeWidth={2.2} />
      </span>
      {!collapsed && (
        <span className="leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight text-slate-900">SupportDesk</span>
          <span className="block text-[11px] text-slate-500">Admin console</span>
        </span>
      )}
    </div>
  )
}

function NavList({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-0.5">
      {!collapsed && <p className="px-3 pb-1.5 pt-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">Workspace</p>}
      {NAV_ITEMS.map(({ label, path, icon: Icon, available }) => (
        <NavLink
          key={path}
          to={path}
          end={path === '/'}
          onClick={onNavigate}
          title={collapsed ? `${label}${available ? '' : ' (coming in Phase 2)'}` : undefined}
          className={({ isActive }) =>
            `group flex h-9 items-center gap-3 rounded-lg text-sm font-medium transition-colors ${collapsed ? 'justify-center' : 'px-3'} ${
              isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon className={`size-[18px] shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate">{label}</span>
                  {!available && <span className="rounded bg-slate-100 px-1.5 py-px text-[10px] font-medium text-slate-500">Soon</span>}
                </>
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

function DemoNotice() {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
        <FlaskConical className="size-3.5" /> Demo prototype
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-amber-800">Fictional data, stored only in this browser.</p>
    </div>
  )
}

export function Sidebar({ collapsed, onToggleCollapsed, mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      {/* Desktop */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-slate-200 bg-white transition-[width] duration-200 lg:flex ${
          collapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <div className={`flex h-16 items-center border-b border-slate-100 ${collapsed ? 'justify-center' : 'px-4'}`}>
          <Brand collapsed={collapsed} />
        </div>
        <div className={`flex-1 overflow-y-auto py-4 ${collapsed ? 'px-2.5' : 'px-3'}`}>
          <NavList collapsed={collapsed} />
        </div>
        <div className={`space-y-3 border-t border-slate-100 p-3`}>
          {collapsed ? (
            <div className="flex justify-center" title="Demo prototype — fictional data stored in this browser">
              <FlaskConical className="size-4 text-amber-600" />
            </div>
          ) : (
            <DemoNotice />
          )}
          <button
            onClick={onToggleCollapsed}
            className={`flex h-9 w-full items-center gap-3 rounded-lg text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-800 ${collapsed ? 'justify-center' : 'px-3'}`}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : undefined}
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
            {!collapsed && 'Collapse'}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-40 lg:hidden ${mobileOpen ? '' : 'pointer-events-none'}`} aria-hidden={!mobileOpen}>
        <div
          className={`absolute inset-0 bg-slate-900/40 transition-opacity ${mobileOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={onCloseMobile}
        />
        <aside
          className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl transition-transform duration-200 ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
            <Brand collapsed={false} />
            <button onClick={onCloseMobile} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Close navigation" tabIndex={mobileOpen ? 0 : -1}>
              <X className="size-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-4">
            <NavList collapsed={false} onNavigate={onCloseMobile} />
          </div>
          <div className="border-t border-slate-100 p-3">
            <DemoNotice />
          </div>
        </aside>
      </div>
    </>
  )
}
