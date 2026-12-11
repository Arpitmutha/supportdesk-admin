import { useState, type FormEvent } from 'react'
import { AVAILABILITIES, AVAILABILITY_META, CAPACITY_RANGE } from '../../lib/constants'
import { cleanAgentInput, validateAgent, type AgentErrors } from '../../lib/validation'
import { useAppStore } from '../../store/useAppStore'
import type { Agent, AgentAvailability, AgentInput } from '../../types'
import { Button } from '../ui/Button'
import { FormField } from '../ui/FormField'
import { errorProps, inputClass } from '../ui/formStyles'
import { Modal } from '../ui/Modal'

interface AgentFormModalProps {
  open: boolean
  onClose: () => void
  /** Edit this agent; omit to add a new one */
  agent?: Agent
  onSaved?: (agent: Agent, mode: 'created' | 'updated' | 'unchanged') => void
}

const EMPTY: AgentInput = { name: '', email: '', team: '', availability: 'online', capacity: 8 }

export function AgentFormModal(props: AgentFormModalProps) {
  return props.open ? <AgentFormDialog {...props} /> : null
}

function AgentFormDialog({ onClose, agent, onSaved }: AgentFormModalProps) {
  const { data, createAgent, updateAgent } = useAppStore()
  const [form, setForm] = useState<AgentInput>(() => (agent ? { name: agent.name, email: agent.email, team: agent.team, availability: agent.availability, capacity: agent.capacity } : { ...EMPTY, team: data.departments[0] ?? '' }))
  // Keep the raw text so a half-typed number is not forced to 0.
  const [capacityText, setCapacityText] = useState(String(form.capacity))
  const [errors, setErrors] = useState<AgentErrors>({})
  const [submitted, setSubmitted] = useState(false)

  const update = <K extends keyof AgentInput>(key: K, value: AgentInput[K]) => {
    const next = { ...form, [key]: value }
    setForm(next)
    if (submitted) setErrors(validateAgent(next, data.agents, agent?.id))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    const found = validateAgent(form, data.agents, agent?.id)
    setErrors(found)
    if (Object.keys(found).length) return
    const clean = cleanAgentInput(form)
    if (agent) {
      const changes = Object.fromEntries((Object.keys(clean) as (keyof AgentInput)[]).filter((k) => clean[k] !== agent[k]).map((k) => [k, clean[k]]))
      const changed = Object.keys(changes).length > 0
      if (changed) updateAgent(agent.id, changes)
      onSaved?.({ ...agent, ...clean }, changed ? 'updated' : 'unchanged')
    } else {
      onSaved?.(createAgent(clean), 'created')
    }
    onClose()
  }

  // Legacy department values from older saved data stay selectable.
  const departments = agent && !data.departments.includes(agent.team) ? [...data.departments, agent.team] : data.departments

  return (
    <Modal
      open
      onClose={onClose}
      title={agent ? `Edit ${agent.name}` : 'Add support agent'}
      description={agent ? `${agent.id} · support agent` : 'Fictional demo record, saved in this browser only.'}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="agent-form">
            {agent ? 'Save changes' : 'Add agent'}
          </Button>
        </>
      }
    >
      <form id="agent-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Full name" htmlFor="agent-name" error={errors.name}>
            <input id="agent-name" className={inputClass} value={form.name} maxLength={80} autoComplete="off" onChange={(e) => update('name', e.target.value)} {...errorProps('agent-name', errors.name)} />
          </FormField>
          <FormField label="Work email" htmlFor="agent-email" error={errors.email}>
            <input id="agent-email" type="email" className={inputClass} value={form.email} maxLength={120} autoComplete="off" onChange={(e) => update('email', e.target.value)} {...errorProps('agent-email', errors.email)} />
          </FormField>
        </div>

        <FormField
          label="Department"
          htmlFor="agent-department"
          error={errors.team}
          hint={departments.length === 0 ? 'No departments exist yet — add one under Settings → Departments.' : 'Departments are managed in Settings.'}
        >
          <select id="agent-department" className={inputClass} value={form.team} onChange={(e) => update('team', e.target.value)} {...errorProps('agent-department', errors.team)}>
            {departments.length === 0 && <option value="">No departments</option>}
            {departments.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Availability" htmlFor="agent-availability">
            <select id="agent-availability" className={inputClass} value={form.availability} onChange={(e) => update('availability', e.target.value as AgentAvailability)}>
              {AVAILABILITIES.map((a) => (
                <option key={a} value={a}>{AVAILABILITY_META[a].label}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Ticket capacity" htmlFor="agent-capacity" error={errors.capacity} hint={`Active tickets this agent can handle (${CAPACITY_RANGE.min}–${CAPACITY_RANGE.max}).`}>
            <input
              id="agent-capacity"
              type="number"
              inputMode="numeric"
              min={CAPACITY_RANGE.min}
              max={CAPACITY_RANGE.max}
              step={1}
              className={inputClass}
              value={capacityText}
              onChange={(e) => {
                setCapacityText(e.target.value)
                update('capacity', e.target.value === '' ? NaN : Number(e.target.value))
              }}
              {...errorProps('agent-capacity', errors.capacity)}
            />
          </FormField>
        </div>
      </form>
    </Modal>
  )
}
