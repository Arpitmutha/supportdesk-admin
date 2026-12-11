import { createContext } from 'react'
import { ADMIN } from '../lib/constants'

/**
 * Local, per-browser preferences. They are kept apart from the support data (AppData)
 * so that resetting the demo data does not undo someone's theme or profile.
 */
export const SETTINGS_KEY = 'supportdesk:settings:v1'

export interface AdminProfile {
  name: string
  email: string
  jobTitle: string
  /** Custom avatar initials; empty means "derive from the name" */
  initials: string
}

export type ThemePreference = 'light' | 'dark' | 'system'
export type NotificationKind = 'assignment' | 'priority' | 'resolution'
export type NotificationPrefs = Record<NotificationKind, boolean>

export interface Preferences {
  profile: AdminProfile
  theme: ThemePreference
  sidebarCollapsed: boolean
  notifications: NotificationPrefs
  /** Activity newer than this counts as an unread in-app notification */
  notificationsReadAt: string
}

export const DEFAULT_PROFILE: AdminProfile = { name: ADMIN.name, email: ADMIN.email, jobTitle: 'Support Operations Manager', initials: '' }
export const THEMES: ThemePreference[] = ['light', 'dark', 'system']
export const NOTIFICATION_KINDS: NotificationKind[] = ['assignment', 'priority', 'resolution']

export function defaultPreferences(now = new Date().toISOString()): Preferences {
  return {
    profile: { ...DEFAULT_PROFILE },
    theme: 'system',
    sidebarCollapsed: false,
    notifications: { assignment: true, priority: true, resolution: true },
    notificationsReadAt: now,
  }
}

const str = (v: unknown, fallback: string) => (typeof v === 'string' ? v : fallback)
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback)

/** Accepts any partial or older shape and fills the gaps with defaults (never throws). */
export function normalizePreferences(value: unknown, base = defaultPreferences()): Preferences {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const p = (v.profile && typeof v.profile === 'object' ? v.profile : {}) as Record<string, unknown>
  const n = (v.notifications && typeof v.notifications === 'object' ? v.notifications : {}) as Record<string, unknown>
  const readAt = str(v.notificationsReadAt, base.notificationsReadAt)
  return {
    profile: {
      name: str(p.name, base.profile.name).trim() || base.profile.name,
      email: str(p.email, base.profile.email),
      jobTitle: str(p.jobTitle, base.profile.jobTitle),
      initials: str(p.initials, base.profile.initials),
    },
    theme: THEMES.includes(v.theme as ThemePreference) ? (v.theme as ThemePreference) : base.theme,
    sidebarCollapsed: bool(v.sidebarCollapsed, base.sidebarCollapsed),
    notifications: {
      assignment: bool(n.assignment, base.notifications.assignment),
      priority: bool(n.priority, base.notifications.priority),
      resolution: bool(n.resolution, base.notifications.resolution),
    },
    notificationsReadAt: Number.isNaN(Date.parse(readAt)) ? base.notificationsReadAt : readAt,
  }
}

export function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) return normalizePreferences(JSON.parse(raw))
    // Before Phase 4 only the sidebar state was stored, under its own key.
    const legacy = localStorage.getItem('supportdesk:pref:sidebarCollapsed')
    return normalizePreferences({ sidebarCollapsed: legacy === null ? false : JSON.parse(legacy) })
  } catch {
    return defaultPreferences()
  }
}

export function savePreferences(prefs: Preferences): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(prefs))
  } catch {
    // Storage unavailable — preferences still apply for this session.
  }
}

export interface PreferencesStore {
  prefs: Preferences
  /** The theme actually shown (system preference resolved) */
  resolvedTheme: 'light' | 'dark'
  updateProfile: (profile: AdminProfile) => void
  setTheme: (theme: ThemePreference) => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setNotification: (kind: NotificationKind, enabled: boolean) => void
  markNotificationsRead: () => void
  replacePreferences: (prefs: Preferences) => void
}

export const PreferencesContext = createContext<PreferencesStore | null>(null)
