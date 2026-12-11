import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, credentialsMatch, DEMO_CREDENTIALS, loadSession, saveSession, SESSION_KEY, type AuthStore, type DemoSession } from './auth'

/** Holds the frontend-only demo session (see auth.ts). Support data and preferences are untouched by sign-in/out. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<DemoSession | null>(loadSession)

  // Signing in or out in another tab applies here too.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SESSION_KEY || e.key === null) setSession(loadSession())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const login = useCallback((email: string, password: string) => {
    if (!credentialsMatch(email, password)) return false
    const next = { email: DEMO_CREDENTIALS.email, signedInAt: new Date().toISOString() }
    saveSession(next)
    setSession(next)
    return true
  }, [])

  const logout = useCallback(() => {
    saveSession(null)
    setSession(null)
  }, [])

  const value = useMemo<AuthStore>(() => ({ session, login, logout }), [session, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
