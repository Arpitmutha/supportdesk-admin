import { useOutletContext } from 'react-router-dom'
import type { ToastMessage } from '../ui/Toast'

export interface LayoutContext {
  openCreateTicket: () => void
  notify: (text: string, action?: ToastMessage['action']) => void
}

export function useLayout() {
  return useOutletContext<LayoutContext>()
}
