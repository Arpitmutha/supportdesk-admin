import type { AppData } from '../types'

/**
 * localStorage persistence for the demo. All data lives in the browser only.
 * The key is versioned so that a change to the data shape can discard stale data.
 */
const STORAGE_KEY = 'supportdesk:data:v1'

function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return ['tickets', 'customers', 'agents', 'activities'].every((k) => Array.isArray(v[k]))
}

export const storage = {
  load(): AppData | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      const parsed: unknown = JSON.parse(raw)
      return isAppData(parsed) ? parsed : null
    } catch {
      return null
    }
  },

  save(data: AppData): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // Storage full or unavailable (e.g. private mode) — the app keeps working in memory.
    }
  },

  clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  },
}

/** Small helper for UI preferences (e.g. sidebar collapsed state). */
export const preferences = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(`supportdesk:pref:${key}`)
      return raw === null ? fallback : (JSON.parse(raw) as T)
    } catch {
      return fallback
    }
  },
  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(`supportdesk:pref:${key}`, JSON.stringify(value))
    } catch {
      // ignore
    }
  },
}
