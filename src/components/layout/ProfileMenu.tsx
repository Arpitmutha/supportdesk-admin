import { ChevronDown, RotateCcw, UserCog } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ADMIN } from '../../lib/constants'
import { useAppStore } from '../../store/useAppStore'
import { Avatar } from '../ui/Avatar'
import { ConfirmDialog } from '../ui/ConfirmDialog'

export function ProfileMenu() {
  const { resetDemoData } = useAppStore()
  const [open, setOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const handleReset = () => {
    resetDemoData()
    setConfirmReset(false)
    navigate('/')
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg p-1 pr-1.5 hover:bg-slate-100"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
      >
        <Avatar name={ADMIN.name} />
        <span className="hidden whitespace-nowrap text-left leading-tight xl:block">
          <span className="block text-sm font-medium text-slate-800">{ADMIN.name}</span>
          <span className="block text-[11px] text-slate-500">Administrator</span>
        </span>
        <ChevronDown className="hidden size-4 text-slate-400 xl:block" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-12 z-40 w-64 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
          <div className="border-b border-slate-100 px-4 pb-3 pt-2">
            <p className="text-sm font-medium text-slate-900">{ADMIN.name}</p>
            <p className="text-xs text-slate-500">{ADMIN.email}</p>
            <p className="mt-1.5 text-[11px] text-slate-400">{ADMIN.role} · no sign-in in this demo</p>
          </div>
          <button
            role="menuitem"
            disabled
            className="flex w-full cursor-not-allowed items-center gap-2.5 px-4 py-2 text-left text-sm text-slate-400"
            title="Available in a later phase"
          >
            <UserCog className="size-4" /> Account settings
            <span className="ml-auto rounded bg-slate-100 px-1.5 py-px text-[10px] font-medium text-slate-500">Soon</span>
          </button>
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false)
              setConfirmReset(true)
            }}
            className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="size-4 text-slate-400" /> Reset demo data
          </button>
        </div>
      )}
      <ConfirmDialog
        open={confirmReset}
        tone="danger"
        title="Reset demo data?"
        message="All tickets, replies, notes and activity will be replaced with the original sample data. Changes you made in this browser will be lost."
        confirmLabel="Reset data"
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  )
}
