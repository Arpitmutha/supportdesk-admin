import { ChartColumn, Headset, LayoutDashboard, Settings, Ticket, Users, type LucideIcon } from 'lucide-react'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  description: string
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', path: '/', icon: LayoutDashboard, description: 'Support performance at a glance' },
  { label: 'Tickets', path: '/tickets', icon: Ticket, description: 'Search, filter, assign and resolve support tickets' },
  { label: 'Customers', path: '/customers', icon: Users, description: 'Customer directory with ticket history and plans' },
  { label: 'Support Agents', path: '/agents', icon: Headset, description: 'Agent roster, availability, capacity and performance' },
  { label: 'Analytics', path: '/analytics', icon: ChartColumn, description: 'Ticket trends, agent performance, satisfaction and backlog ageing' },
  { label: 'Settings', path: '/settings', icon: Settings, description: 'Profile, appearance, notifications, departments and data' },
]

export function findNavItem(pathname: string): NavItem | undefined {
  if (pathname === '/') return NAV_ITEMS[0]
  return NAV_ITEMS.find((item) => item.path !== '/' && pathname.startsWith(item.path))
}
