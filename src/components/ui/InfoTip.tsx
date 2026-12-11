import { Info } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * A small "i" button that explains a figure on hover, focus or tap.
 * The tooltip is portalled so containers with overflow: hidden cannot clip it,
 * and the text stays available to screen readers through aria-describedby.
 */
export function InfoTip({ text, label }: { text: string; label: string }) {
  const id = useId()
  const ref = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    if (!open || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    const width = 256
    setPos({ top: r.bottom + 6, left: Math.min(Math.max(8, r.left + r.width / 2 - width / 2), window.innerWidth - width - 8) })
  }, [open])

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label={`How “${label}” is calculated`}
        aria-describedby={id}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        className="inline-flex rounded-full text-slate-400 hover:text-slate-600 focus-visible:text-slate-600"
      >
        <Info className="size-3.5" />
      </button>
      {/* Always rendered (hidden) so aria-describedby resolves even when closed */}
      {createPortal(
        <span
          id={id}
          role="tooltip"
          style={pos ? { top: pos.top, left: pos.left } : undefined}
          className={`fixed z-50 w-64 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-600 shadow-lg ${open && pos ? '' : 'hidden'}`}
        >
          {text}
        </span>,
        document.body,
      )}
    </>
  )
}
