import { Link } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { Card } from '../components/ui/Card'

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" breadcrumbs={[{ label: 'SupportDesk', to: '/' }, { label: 'Not found' }]} />
      <Card bodyClassName="px-6 py-16 text-center">
        <p className="text-sm text-slate-500">The page you are looking for does not exist.</p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-700">Go to Overview</Link>
      </Card>
    </>
  )
}
