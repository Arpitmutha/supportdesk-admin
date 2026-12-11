import { createContext } from 'react'

/**
 * FRONTEND-ONLY DEMO AUTHENTICATION.
 *
 * The credentials below ship inside the JavaScript bundle and are compared in
 * the browser. This gates the demo UI behind a login screen; it provides no
 * real security, no server-side authentication and no authorization. Anyone
 * can read these values or set the session key by hand.
 */
export const DEMO_CREDENTIALS = { email: 'admin@supportdesk.demo', password: 'SupportDesk@123' } as const

export const SESSION_KEY = 'supportdesk:session:v1'

export interface DemoSession {
  email: string
  signedInAt: string
}

export interface AuthStore {
  session: DemoSession | null
  /** Returns false when the email/password pair is not the demo credentials. */
  login: (email: string, password: string) => boolean
  logout: () => void
}

export const AuthContext = createContext<AuthStore | null>(null)

export function credentialsMatch(email: string, password: string) {
  return email.trim().toLowerCase() === DEMO_CREDENTIALS.email && password === DEMO_CREDENTIALS.password
}

/** Reads a stored session; anything malformed counts as signed out. */
export function loadSession(): DemoSession | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null')
    if (raw && raw.email === DEMO_CREDENTIALS.email && typeof raw.signedInAt === 'string' && !Number.isNaN(Date.parse(raw.signedInAt))) {
      return { email: raw.email, signedInAt: raw.signedInAt }
    }
  } catch {
    // fall through
  }
  return null
}

export function saveSession(session: DemoSession | null) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    // Storage unavailable: the session then lasts only until the page reloads.
  }
}
