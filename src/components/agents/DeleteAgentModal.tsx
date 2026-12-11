import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { isActive } from '../../lib/metrics'
import { useAppStore } from '../../store/useAppStore'
import type { Agent } from '../../types'
import { Button } from '../ui/Button'
import { compactSelectClass } from '../ui/formStyles'
import { Modal } from '../ui/Modal'

interface DeleteAgentModalProps {
  open: boolean
  agent: Agent
  onClose: () => void
  onDeleted: () => void
  onReassigned: (count: number, targetName: string) => void
}

export function DeleteAgentModal(props: DeleteAgentModalProps) {
  return props.open ? <DeleteAgentDialog {...props} /> : null
}

const UNASSIGN = '__unassign'

/**
 * Deleting an agent who is still referenced by tickets is blocked. The dialog explains why and
 * offers a one-step move of those tickets to another agent (or to unassigned); once nothing
 * references the agent, the same dialog confirms the deletion.
 */
function DeleteAgentDialog({ agent, onClose, onDeleted, onReassigned }: DeleteAgentModalProps) {
  const { data, assignTickets, deleteAgent } = useAppStore()
  const referenced = data.tickets.filter((t) => t.assigneeId === agent.id)
  const active = referenced.filter(isActive).length
  const others = data.agents.filter((a) => a.id !== agent.id)
  const [target, setTarget] = useState<string>(others[0]?.id ?? UNASSIGN)

  if (referenced.length === 0) {
    return (
      <Modal
        open
        onClose={onClose}
        size="sm"
        title={`Delete ${agent.name}?`}
        footer={
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button
              variant="danger"
              autoFocus
              onClick={() => {
                if (deleteAgent(agent.id)) onDeleted()
              }}
            >
              Delete agent
            </Button>
          </>
        }
      >
        <div className="flex gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <TriangleAlert className="size-5" />
          </span>
          <p className="text-sm leading-relaxed text-slate-600">
            No tickets reference {agent.name}. The agent will be permanently removed from this browser&apos;s demo data. This cannot be undone.
          </p>
        </div>
      </Modal>
    )
  }

  const targetName = target === UNASSIGN ? 'Unassigned' : (others.find((a) => a.id === target)?.name ?? '')

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={`${agent.name} can’t be deleted yet`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={() => {
              assignTickets(
                referenced.map((t) => t.id),
                target === UNASSIGN ? null : target,
              )
              onReassigned(referenced.length, targetName)
            }}
          >
            Move {referenced.length} {referenced.length === 1 ? 'ticket' : 'tickets'}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-slate-600">
        <strong className="text-slate-900">{referenced.length} {referenced.length === 1 ? 'ticket references' : 'tickets reference'}</strong> this agent ({active} active,{' '}
        {referenced.length - active} resolved or closed). Deleting the agent would leave those tickets pointing at someone who no longer exists.
      </p>
      <label htmlFor="reassign-target" className="mt-4 block text-sm font-medium text-slate-700">Move all of them to</label>
      <select id="reassign-target" className={`${compactSelectClass} mt-1 w-full`} value={target} onChange={(e) => setTarget(e.target.value)}>
        {others.map((a) => (
          <option key={a.id} value={a.id}>{a.name} · {a.team}</option>
        ))}
        <option value={UNASSIGN}>Unassigned</option>
      </select>
      <p className="mt-2 text-xs text-slate-500">
        Each move is logged on the ticket. Resolved tickets will count towards the new agent’s history{target === UNASSIGN ? ' — or no one’s, if unassigned' : ''}. You can then delete {agent.name}.
      </p>
    </Modal>
  )
}
