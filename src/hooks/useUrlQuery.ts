import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * List state (search, filters, sort, page) kept in the URL, so it survives
 * reloads, can be shared, and is restored when returning from a detail page.
 * Any change other than the page itself returns to page 1.
 */
export function useUrlQuery<Q extends object>(parse: (params: URLSearchParams) => Q, serialize: (query: Q) => URLSearchParams) {
  const [params, setParams] = useSearchParams()
  const query = useMemo(() => parse(params), [params, parse])

  const replaceQuery = useCallback((next: Q) => setParams(serialize(next), { replace: true }), [setParams, serialize])

  const setQuery = useCallback(
    (patch: Partial<Q>) => {
      const resetsPage = 'page' in query && Object.keys(patch).some((k) => k !== 'page')
      replaceQuery({ ...query, ...patch, ...(resetsPage ? { page: 1 } : {}) })
    },
    [query, replaceQuery],
  )

  return { query, setQuery, replaceQuery }
}
