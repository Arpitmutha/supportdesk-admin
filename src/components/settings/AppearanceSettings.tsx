import { Monitor, Moon, PanelLeft, PanelLeftClose, Sun, type LucideIcon } from 'lucide-react'
import type { ThemePreference } from '../../store/preferences'
import { usePreferences } from '../../store/usePreferences'
import { Card } from '../ui/Card'

const THEME_OPTIONS: { value: ThemePreference; label: string; description: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', description: 'Always light', icon: Sun },
  { value: 'dark', label: 'Dark', description: 'Always dark', icon: Moon },
  { value: 'system', label: 'System', description: 'Follow your device setting', icon: Monitor },
]

function OptionCard({ name, checked, onChange, label, description, icon: Icon }: { name: string; checked: boolean; onChange: () => void; label: string; description: string; icon: LucideIcon }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${checked ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-slate-200 hover:bg-slate-50'}`}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-0.5 size-4 accent-blue-600" />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
          <Icon className="size-4 text-slate-500" /> {label}
        </span>
        <span className="block text-xs text-slate-500">{description}</span>
      </span>
    </label>
  )
}

export function AppearanceSettings() {
  const { prefs, resolvedTheme, setTheme, setSidebarCollapsed } = usePreferences()
  return (
    <Card title="Appearance" description="Applied immediately and remembered in this browser">
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Theme</legend>
        <p className="mt-0.5 text-xs text-slate-500">
          Currently showing the <span data-testid="resolved-theme">{resolvedTheme}</span> theme. Applies to every page, chart, dialog and form.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {THEME_OPTIONS.map((o) => (
            <OptionCard key={o.value} name="theme" checked={prefs.theme === o.value} onChange={() => setTheme(o.value)} {...o} />
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-6 border-t border-slate-100 pt-5">
        <legend className="sr-only">Sidebar</legend>
        <p className="text-sm font-semibold text-slate-900" aria-hidden>Sidebar</p>
        <p className="mt-0.5 text-xs text-slate-500">How the navigation sidebar appears on large screens. On phones it always opens as a drawer.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <OptionCard name="sidebar" checked={!prefs.sidebarCollapsed} onChange={() => setSidebarCollapsed(false)} label="Expanded" description="Icons with labels" icon={PanelLeft} />
          <OptionCard name="sidebar" checked={prefs.sidebarCollapsed} onChange={() => setSidebarCollapsed(true)} label="Collapsed" description="Icons only, more room for content" icon={PanelLeftClose} />
        </div>
      </fieldset>
    </Card>
  )
}
