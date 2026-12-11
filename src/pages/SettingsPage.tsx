import { Bell, Building2, Database, Info, Palette, UserRound, type LucideIcon } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { inputClass } from '../components/ui/formStyles'
import { AboutSettings } from '../components/settings/AboutSettings'
import { AppearanceSettings } from '../components/settings/AppearanceSettings'
import { DataSettings } from '../components/settings/DataSettings'
import { DepartmentSettings } from '../components/settings/DepartmentSettings'
import { NotificationSettings } from '../components/settings/NotificationSettings'
import { ProfileSettings } from '../components/settings/ProfileSettings'
import { usePreferences } from '../store/usePreferences'

const SECTIONS = [
  { key: 'profile', label: 'Admin profile', icon: UserRound },
  { key: 'appearance', label: 'Appearance', icon: Palette },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'departments', label: 'Departments', icon: Building2 },
  { key: 'data', label: 'Data management', icon: Database },
  { key: 'about', label: 'About', icon: Info },
] as const satisfies readonly { key: string; label: string; icon: LucideIcon }[]

type SectionKey = (typeof SECTIONS)[number]['key']

export function SettingsPage() {
  const [params, setParams] = useSearchParams()
  const { prefs } = usePreferences()
  const requested = params.get('section')
  const go = (key: SectionKey) => setParams(key === 'profile' ? {} : { section: key }, { replace: true })
  const section: SectionKey = SECTIONS.some((s) => s.key === requested) ? (requested as SectionKey) : 'profile'

  return (
    <>
      <PageHeader title="Settings" breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Settings' }]} description="Local preferences and data for this demo workspace" />
      <div className="grid gap-6 lg:grid-cols-[13rem_1fr]">
        {/* Phones and tablets: a compact section picker */}
        <div className="lg:hidden">
          <label htmlFor="settings-section" className="sr-only">Settings section</label>
          <select id="settings-section" className={inputClass} value={section} onChange={(e) => go(e.target.value as SectionKey)}>
            {SECTIONS.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
        </div>
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="flex flex-col gap-1">
            {SECTIONS.map(({ key, label, icon: Icon }) => (
              <li key={key} className="shrink-0">
                <button
                  type="button"
                  onClick={() => go(key)}
                  aria-current={section === key ? 'page' : undefined}
                  className={`flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    section === key ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="size-4" /> {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 max-w-3xl">
          {section === 'profile' && <ProfileSettings key={JSON.stringify(prefs.profile)} />}
          {section === 'appearance' && <AppearanceSettings />}
          {section === 'notifications' && <NotificationSettings />}
          {section === 'departments' && <DepartmentSettings />}
          {section === 'data' && <DataSettings />}
          {section === 'about' && <AboutSettings />}
        </div>
      </div>
    </>
  )
}
