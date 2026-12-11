import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { loadPreferences, PreferencesContext, savePreferences, type AdminProfile, type NotificationKind, type Preferences, type PreferencesStore, type ThemePreference } from './preferences'

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')
function subscribeSystemTheme(onChange: () => void) {
  const mq = darkQuery()
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(loadPreferences)
  const systemDark = useSyncExternalStore(subscribeSystemTheme, () => darkQuery().matches)
  const resolvedTheme = prefs.theme === 'system' ? (systemDark ? 'dark' : 'light') : prefs.theme

  useEffect(() => savePreferences(prefs), [prefs])

  // index.html applies the stored theme before first paint; this keeps it in sync afterwards.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark')
    document.documentElement.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  const patch = useCallback((change: Partial<Preferences>) => setPrefs((p) => ({ ...p, ...change })), [])
  const updateProfile = useCallback((profile: AdminProfile) => patch({ profile }), [patch])
  const setTheme = useCallback((theme: ThemePreference) => patch({ theme }), [patch])
  const setSidebarCollapsed = useCallback((sidebarCollapsed: boolean) => patch({ sidebarCollapsed }), [patch])
  const setNotification = useCallback(
    (kind: NotificationKind, enabled: boolean) => setPrefs((p) => ({ ...p, notifications: { ...p.notifications, [kind]: enabled } })),
    [],
  )
  const markNotificationsRead = useCallback(() => patch({ notificationsReadAt: new Date().toISOString() }), [patch])
  const replacePreferences = useCallback((next: Preferences) => setPrefs(next), [])

  const value = useMemo<PreferencesStore>(
    () => ({ prefs, resolvedTheme, updateProfile, setTheme, setSidebarCollapsed, setNotification, markNotificationsRead, replacePreferences }),
    [prefs, resolvedTheme, updateProfile, setTheme, setSidebarCollapsed, setNotification, markNotificationsRead, replacePreferences],
  )
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}
