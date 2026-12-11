import { initials } from '../../lib/format'

const TONES = [
  'bg-blue-100 text-blue-700',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-800',
  'bg-rose-100 text-rose-700',
  'bg-cyan-100 text-cyan-700',
  'bg-slate-200 text-slate-700',
]

function toneFor(name: string) {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return TONES[hash % TONES.length]
}

const SIZES = { xs: 'size-6 text-[10px]', sm: 'size-8 text-xs', md: 'size-9 text-sm' }

export function Avatar({ name, label, size = 'sm', className = '' }: { name: string; label?: string; size?: keyof typeof SIZES; className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${SIZES[size]} ${toneFor(name)} ${className}`}
      aria-hidden
    >
      {label?.trim() ? label.trim().toUpperCase() : initials(name)}
    </span>
  )
}
