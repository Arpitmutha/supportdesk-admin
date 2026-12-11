import { useState, type FormEvent } from 'react'
import { AVAILABILITIES, AVAILABILITY_META, CAPACITY_RANGE } from '../../lib/constants'
import { capacityError } from '../../lib/validation'
import type { Agent, AgentAvailability } from '../../types'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { compactSelectClass, errorProps } from '../ui/formStyles'
import { WorkloadMeter } from '../ui/WorkloadMeter'

interface AgentSettingsCardProps {
  agent: Agent
  active: number
  onAvailability: (availability: AgentAvailability) => void
  onCapacity: (capacity: number) => void
}

/** Availability saves on change; capacity is typed, validated and saved explicitly. */
export function AgentSettingsCard({ agent, active, onAvailability, onCapacity }: AgentSettingsCardProps) {
  return (
    <Card title="Availability & capacity" description="Used for workload and the “Available” count">
      <div className="space-y-4">
        <div>
          <label htmlFor="agent-availability-select" className="text-xs font-medium text-slate-500">Availability</label>
          <select
            id="agent-availability-select"
            className={`${compactSelectClass} mt-1 w-full`}
            value={agent.availability}
            onChange={(e) => onAvailability(e.target.value as AgentAvailability)}
          >
            {AVAILABILITIES.map((a) => (
              <option key={a} value={a}>{AVAILABILITY_META[a].label}</option>
            ))}
          </select>
        </div>
        {/* Keyed by the saved value so the input resets if capacity changes elsewhere (e.g. Edit). */}
        <CapacityForm key={agent.capacity} capacity={agent.capacity} active={active} onSave={onCapacity} />
        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-500">Current workload</p>
          <WorkloadMeter active={active} capacity={agent.capacity} name={agent.name} />
        </div>
      </div>
    </Card>
  )
}

function CapacityForm({ capacity, active, onSave }: { capacity: number; active: number; onSave: (capacity: number) => void }) {
  const [text, setText] = useState(String(capacity))
  const [error, setError] = useState<string>()
  const value = Number(text)
  const dirty = text !== String(capacity)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const problem = text.trim() === '' ? capacityError(NaN) : capacityError(value)
    setError(problem)
    if (!problem) onSave(value)
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="agent-capacity-input" className="text-xs font-medium text-slate-500">Ticket handling capacity</label>
      <div className="mt-1 flex gap-2">
        <input
          id="agent-capacity-input"
          type="number"
          inputMode="numeric"
          min={CAPACITY_RANGE.min}
          max={CAPACITY_RANGE.max}
          step={1}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setError(undefined)
          }}
          className="h-9 w-24 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-400 focus:outline-none focus:ring-3 focus:ring-blue-100 aria-[invalid=true]:border-red-300"
          {...errorProps('agent-capacity-input', error)}
        />
        <Button type="submit" disabled={!dirty}>Save capacity</Button>
      </div>
      {error ? (
        <p id="agent-capacity-input-error" className="mt-1 text-xs text-red-600">{error}</p>
      ) : (
        dirty && !Number.isNaN(value) && value < active && <p className="mt-1 text-xs text-amber-700">Below the {active} active tickets this agent already has — they will show as over capacity.</p>
      )}
    </form>
  )
}
