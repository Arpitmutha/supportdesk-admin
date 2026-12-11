import { ChartColumn, Headset, LayoutDashboard, Settings, Ticket, Users, type LucideIcon } from 'lucide-react'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  description: string
  /** Modules not yet built in the current phase */
  available: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', path: '/', icon: LayoutDashboard, description: 'Support performance at a glance', available: true },
  { label: 'Tickets', path: '/tickets', icon: Ticket, description: 'Search, filter, assign and resolve support tickets', available: true },
  { label: 'Customers', path: '/customers', icon: Users, description: 'Customer directory with ticket history and plans', available: false },
  { label: 'Support Agents', path: '/agents', icon: Headset, description: 'Agent roster, availability, capacity and performance', available: false },
  { label: 'Analytics', path: '/analytics', icon: ChartColumn, description: 'Trends, SLA performance and satisfaction reports', available: false },
  { label: 'Settings', path: '/settings', icon: Settings, description: 'Workspace preferences, categories and demo data', available: false },
]

export function findNavItem(pathname: string): NavItem | undefined {
  if (pathname === '/') return NAV_ITEMS[0]
  return NAV_ITEMS.find((item) => item.path !== '/' && pathname.startsWith(item.path))
}
