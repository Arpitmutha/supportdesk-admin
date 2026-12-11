import { Construction } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { findNavItem } from '../components/layout/navigation'
import { Card } from '../components/ui/Card'

/** Shown for modules that are planned but not yet built in Phase 1. */
export function ModulePlaceholderPage() {
  const { pathname } = useLocation()
  const item = findNavItem(pathname)
  if (!item) return null
  const Icon = item.icon

  return (
    <>
      <PageHeader title={item.label} description={item.description} breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: item.label }]} />
      <Card bodyClassName="flex flex-col items-center px-6 py-16 text-center">
        <span className="relative flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <Icon className="size-6" />
          <Construction className="absolute -bottom-1.5 -right-1.5 size-5 rounded-full bg-white p-0.5 text-amber-600" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-slate-900">{item.label} is coming in Phase 2</h2>
        <p className="mt-1 max-w-md text-sm text-slate-500">
          This module is not available in the current demo build. The Overview dashboard is fully functional and uses the same data
          this module will manage.
        </p>
        <Link to="/" className="mt-5 text-sm font-medium text-blue-600 hover:text-blue-700">Back to Overview</Link>
      </Card>
    </>
  )
}
