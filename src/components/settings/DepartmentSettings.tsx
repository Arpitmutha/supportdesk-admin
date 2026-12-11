import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { DEPARTMENT_NAME_MAX } from '../../lib/constants'
import { departmentError } from '../../lib/validation'
import { useAppStore } from '../../store/useAppStore'
import { useLayout } from '../layout/layoutContext'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { inputClass } from '../ui/formStyles'
import { Modal } from '../ui/Modal'

const tidy = (name: string) => name.trim().replace(/\s+/g, ' ')

export function DepartmentSettings() {
  const { data, addDepartment, renameDepartment, deleteDepartment } = useAppStore()
  const { notify } = useLayout()
  const navigate = useNavigate()
  const [newName, setNewName] = useState('')
  const [addError, setAddError] = useState<string>()
  const [editing, setEditing] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editError, setEditError] = useState<string>()
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)

  const agentCount = (name: string) => data.agents.filter((a) => a.team === name).length
  const blocked = pendingDelete !== null && agentCount(pendingDelete) > 0

  const add = (e: FormEvent) => {
    e.preventDefault()
    const error = departmentError(newName, data.departments)
    setAddError(error)
    if (error) return
    addDepartment(tidy(newName))
    notify(`Department “${tidy(newName)}” added.`)
    setNewName('')
  }

  const saveRename = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const name = tidy(editName)
    if (name === editing) return setEditing(null)
    const error = departmentError(name, data.departments, editing)
    setEditError(error)
    if (error) return
    const moved = agentCount(editing)
    renameDepartment(editing, name)
    notify(moved ? `Renamed to “${name}”; ${moved} ${moved === 1 ? 'agent' : 'agents'} updated.` : `Renamed to “${name}”.`)
    setEditing(null)
  }

  return (
    <Card title="Departments" description="Used in agent profiles, the agent form and the agent directory filters" bodyClassName="">
      <form onSubmit={add} noValidate className="border-b border-slate-100 px-5 py-4">
        <label htmlFor="department-new" className="text-sm font-medium text-slate-700">Add a department</label>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <input
            id="department-new"
            className={inputClass}
            value={newName}
            maxLength={DEPARTMENT_NAME_MAX}
            placeholder="e.g. Onboarding"
            onChange={(e) => {
              setNewName(e.target.value)
              if (addError) setAddError(undefined)
            }}
            aria-invalid={!!addError}
            aria-describedby={addError ? 'department-new-error' : undefined}
          />
          <Button type="submit" variant="primary">
            <Plus className="size-4" /> Add department
          </Button>
        </div>
        {addError && <p id="department-new-error" className="mt-1 text-xs text-red-600">{addError}</p>}
      </form>

      {data.departments.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">No departments yet. Add one above before creating agents.</p>
      ) : (
        <ul className="divide-y divide-slate-100" aria-label="Departments">
          {data.departments.map((d) => {
            const count = agentCount(d)
            return (
              <li key={d} className="px-5 py-3" data-department={d}>
                {editing === d ? (
                  <form onSubmit={saveRename} noValidate className="flex flex-col gap-2 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <label htmlFor="department-rename" className="sr-only">New name for {d}</label>
                      <input
                        id="department-rename"
                        autoFocus
                        className={inputClass}
                        value={editName}
                        maxLength={DEPARTMENT_NAME_MAX}
                        onChange={(e) => {
                          setEditName(e.target.value)
                          if (editError) setEditError(undefined)
                        }}
                        onKeyDown={(e) => e.key === 'Escape' && setEditing(null)}
                        aria-invalid={!!editError}
                        aria-describedby={editError ? 'department-rename-error' : undefined}
                      />
                      {editError && <p id="department-rename-error" className="mt-1 text-xs text-red-600">{editError}</p>}
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" variant="primary" size="sm" className="h-9">
                        <Check className="size-4" /> Save
                      </Button>
                      <Button size="sm" className="h-9" onClick={() => setEditing(null)}>
                        <X className="size-4" /> Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{d}</p>
                      <p className="text-xs text-slate-500">{count === 0 ? 'No agents' : `${count} ${count === 1 ? 'agent' : 'agents'}`}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Rename ${d}`}
                      onClick={() => {
                        setEditing(d)
                        setEditName(d)
                        setEditError(undefined)
                      }}
                    >
                      <Pencil className="size-3.5" /> Rename
                    </Button>
                    <Button size="sm" variant="dangerGhost" aria-label={`Delete ${d}`} onClick={() => setPendingDelete(d)}>
                      <Trash2 className="size-3.5" /> Delete
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {blocked && pendingDelete && (
        <Modal
          open
          size="sm"
          onClose={() => setPendingDelete(null)}
          title={`“${pendingDelete}” can’t be deleted`}
          footer={
            <>
              <Button onClick={() => setPendingDelete(null)}>Close</Button>
              <Button variant="primary" onClick={() => navigate(`/agents?department=${encodeURIComponent(pendingDelete)}`)}>
                View its agents
              </Button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-slate-600">
            {agentCount(pendingDelete)} {agentCount(pendingDelete) === 1 ? 'agent belongs' : 'agents belong'} to this department. Move them to another department (edit each agent), or rename the department instead, then try again.
          </p>
        </Modal>
      )}
      <ConfirmDialog
        open={pendingDelete !== null && !blocked}
        tone="danger"
        title={`Delete “${pendingDelete ?? ''}”?`}
        message="No agents belong to this department. It will be removed from the agent form and filters."
        confirmLabel="Delete department"
        onConfirm={() => {
          if (pendingDelete && deleteDepartment(pendingDelete)) notify(`Department “${pendingDelete}” deleted.`)
          setPendingDelete(null)
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </Card>
  )
}
