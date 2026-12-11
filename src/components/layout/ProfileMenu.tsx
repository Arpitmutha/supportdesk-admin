import { ChevronDown, LogOut, RotateCcw, UserCog } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../../store/useAppStore'
import { useAuth } from '../../store/useAuth'
import { usePreferences } from '../../store/usePreferences'
import { Avatar } from '../ui/Avatar'
import { ConfirmDialog } from '../ui/ConfirmDialog'

export function ProfileMenu() {
  const { resetDemoData } = useAppStore()
  const { profile } = usePreferences().prefs
  const { logout } = useAuth()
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
        <Avatar name={profile.name} label={profile.initials} />
        <span className="hidden whitespace-nowrap text-left leading-tight xl:block">
          <span className="block max-w-40 truncate text-sm font-medium text-slate-800">{profile.name}</span>
          <span className="block max-w-40 truncate text-[11px] text-slate-500">{profile.jobTitle || 'Administrator'}</span>
        </span>
        <ChevronDown className="hidden size-4 text-slate-400 xl:block" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-12 z-40 w-64 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
          <div className="border-b border-slate-100 px-4 pb-3 pt-2">
            <p className="truncate text-sm font-medium text-slate-900">{profile.name}</p>
            <p className="truncate text-xs text-slate-500">{profile.email}</p>
            <p className="mt-1.5 text-[11px] text-slate-400">Demo session · frontend-only sign-in</p>
          </div>
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false)
              navigate('/settings?section=profile')
            }}
            className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
          >
            <UserCog className="size-4 text-slate-400" /> Account settings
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
          <div className="my-1.5 border-t border-slate-100" />
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false)
              logout()
              navigate('/login', { replace: true })
            }}
            className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="size-4 text-slate-400" /> Sign out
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
