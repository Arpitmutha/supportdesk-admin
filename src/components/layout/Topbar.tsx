import { Menu, Plus } from 'lucide-react'
import { Button } from '../ui/Button'
import { GlobalSearch } from './GlobalSearch'
import { NotificationBell } from './NotificationBell'
import { ProfileMenu } from './ProfileMenu'

interface TopbarProps {
  onOpenMobileNav: () => void
  onCreateTicket: () => void
}

export function Topbar({ onOpenMobileNav, onCreateTicket }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      <button onClick={onOpenMobileNav} className="-ml-1 rounded-md p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Open navigation">
        <Menu className="size-5" />
      </button>
      <GlobalSearch />
      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
        <Button variant="primary" onClick={onCreateTicket} className="max-sm:w-9 max-sm:px-0" aria-label="Create ticket">
          <Plus className="size-4" />
          <span className="hidden sm:inline">New ticket</span>
        </Button>
        <NotificationBell />
        <span className="hidden h-6 w-px bg-slate-200 sm:block" aria-hidden />
        <ProfileMenu />
      </div>
    </header>
  )
}
