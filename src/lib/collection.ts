/** Generic helpers shared by every list view (tickets, customers, agents). */

export const PAGE_SIZES = [10, 25, 50]

export type SortDir = 'asc' | 'desc'

export function paginate<T>(items: T[], page: number, size: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(Math.max(1, page), pageCount)
  const start = (current - 1) * size
  return { items: items.slice(start, start + size), page: current, pageCount, start, end: Math.min(start + size, items.length), total: items.length }
}

/** Case-insensitive "any of these fields contains the query" match. */
export function matchesText(query: string, ...fields: (string | null | undefined)[]): boolean {
  const q = query.trim().toLowerCase()
  return !q || fields.some((f) => (f ?? '').toLowerCase().includes(q))
}

/** Readers for URL search params that ignore invalid values. */
export function paramReader(params: URLSearchParams) {
  return {
    pick<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
      const v = params.get(key) as T | null
      return v && allowed.includes(v) ? v : fallback
    },
    positiveInt(key: string, fallback: number): number {
      const n = Number(params.get(key))
      return Number.isInteger(n) && n > 0 ? n : fallback
    },
    pageSize(key = 'size'): number {
      const n = Number(params.get(key))
      return PAGE_SIZES.includes(n) ? n : PAGE_SIZES[0]
    },
    text(key: string): string {
      return params.get(key) ?? ''
    },
  }
}

/** Writes only values that differ from the defaults, so URLs stay short and shareable. */
export function serializeParams<Q extends object>(query: Q, defaults: Q): URLSearchParams {
  const params = new URLSearchParams()
  for (const key of Object.keys(query) as (keyof Q)[]) {
    const value = query[key]
    if (value !== defaults[key] && value !== '') params.set(String(key), String(value))
  }
  return params
}

/** Clicking the active column flips direction; a new column starts at its natural direction. */
export function toggleSort<K extends string>(current: { sort: K; dir: SortDir }, key: K, options: { key: K; defaultDir: SortDir }[]): { sort: K; dir: SortDir } {
  if (current.sort === key) return { sort: key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
  return { sort: key, dir: options.find((o) => o.key === key)?.defaultDir ?? 'asc' }
}
