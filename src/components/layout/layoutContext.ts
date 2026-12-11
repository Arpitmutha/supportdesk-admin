import { useOutletContext } from 'react-router-dom'

export interface LayoutContext {
  openCreateTicket: () => void
}

export function useLayout() {
  return useOutletContext<LayoutContext>()
}
