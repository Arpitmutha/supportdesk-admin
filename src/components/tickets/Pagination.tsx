import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PAGE_SIZES } from '../../lib/tickets'
import { compactSelectClass } from '../ui/formStyles'

interface PaginationProps {
  page: number
  pageCount: number
  start: number
  end: number
  total: number
  size: number
  onPage: (page: number) => void
  onSize: (size: number) => void
}

/** Page numbers with ellipses: 1 … 4 5 6 … 12 */
function pageList(page: number, count: number): (number | '…')[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  const pages = new Set([1, count, page - 1, page, page + 1].filter((p) => p >= 1 && p <= count))
  const sorted = [...pages].sort((a, b) => a - b)
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? ['…' as const, p] : [p]))
}

export function Pagination({ page, pageCount, start, end, total, size, onPage, onSize }: PaginationProps) {
  const btn = 'flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm disabled:cursor-not-allowed disabled:text-slate-300'
  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <span>
          Showing <span className="font-medium text-slate-700">{total ? start + 1 : 0}–{end}</span> of <span className="font-medium text-slate-700">{total}</span>
        </span>
        <label className="flex items-center gap-2">
          <span className="hidden sm:inline">Rows</span>
          <select className={`${compactSelectClass} h-8`} value={size} onChange={(e) => onSize(Number(e.target.value))} aria-label="Rows per page">
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <nav aria-label="Pagination" className="flex items-center gap-1">
        <button className={`${btn} text-slate-600 hover:bg-slate-100`} onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft className="size-4" />
        </button>
        {pageList(page, pageCount).map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-1 text-sm text-slate-400">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPage(p)}
              aria-current={p === page ? 'page' : undefined}
              className={`${btn} ${p === page ? 'bg-blue-50 font-semibold text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              {p}
            </button>
          ),
        )}
        <button className={`${btn} text-slate-600 hover:bg-slate-100`} onClick={() => onPage(page + 1)} disabled={page >= pageCount} aria-label="Next page">
          <ChevronRight className="size-4" />
        </button>
      </nav>
    </div>
  )
}
