import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { SortDir } from '../../lib/collection'

interface SortHeaderProps<K extends string> {
  label: string
  sortKey: K
  sort: K
  dir: SortDir
  onSort: (key: K) => void
  align?: 'left' | 'right'
  className?: string
}

/** A table header cell that sorts by its column and reports state via aria-sort. */
export function SortHeader<K extends string>({ label, sortKey, sort, dir, onSort, align = 'left', className = '' }: SortHeaderProps<K>) {
  const active = sort === sortKey
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <th
      scope="col"
      aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={`px-3 py-2.5 font-medium ${align === 'right' ? 'text-right' : ''} ${className}`}
    >
      <button onClick={() => onSort(sortKey)} className={`inline-flex items-center gap-1 rounded hover:text-slate-900 ${active ? 'text-slate-900' : ''}`}>
        {label}
        <Icon className={`size-3.5 ${active ? 'text-blue-600' : 'text-slate-300'}`} />
      </button>
    </th>
  )
}
