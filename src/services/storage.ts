import type { AppData } from '../types'

/**
 * localStorage persistence for the demo. All data lives in the browser only.
 * The key is versioned so that an incompatible change to the data shape can discard stale data;
 * additive changes are migrated in `normalize` instead.
 */
const STORAGE_KEY = 'supportdesk:data:v1'

const REQUIRED = ['tickets', 'customers', 'agents', 'activities'] as const

/** Validates stored data and fills in collections added after it was saved. */
function normalize(value: unknown): AppData | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  if (!REQUIRED.every((k) => Array.isArray(v[k]))) return null
  const data = v as unknown as AppData
  return {
    ...data,
    // Phase 3 added optional customer profile fields.
    customers: data.customers.map((c) => ({ ...c, phone: c.phone ?? null, jobTitle: c.jobTitle ?? null, location: c.location ?? null })),
    // Phase 2 added conversation messages; Phase 1 data simply starts with none.
    messages: Array.isArray(v.messages) ? (v.messages as AppData['messages']) : [],
  }
}

export const storage = {
  load(): AppData | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? normalize(JSON.parse(raw)) : null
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
