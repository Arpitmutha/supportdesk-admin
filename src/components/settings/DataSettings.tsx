import { Download, FileWarning, HardDrive, RotateCcw, Upload } from 'lucide-react'
import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import { BACKUP_MAX_BYTES, createBackup, downloadJson, parseBackup, type BackupResult } from '../../lib/backup'
import { formatDateTime } from '../../lib/format'
import { useAppStore } from '../../store/useAppStore'
import { usePreferences } from '../../store/usePreferences'
import { useLayout } from '../layout/layoutContext'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { Modal } from '../ui/Modal'

type ValidBackup = Extract<BackupResult, { ok: true }>

function storageBytes(): number {
  let total = 0
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith('supportdesk:')) total += (key.length + (localStorage.getItem(key)?.length ?? 0)) * 2
    }
  } catch {
    // storage unavailable
  }
  return total
}
const kb = (bytes: number) => `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`

export function DataSettings() {
  const { data, replaceData, resetDemoData } = useAppStore()
  const { prefs, replacePreferences } = usePreferences()
  const { notify } = useLayout()
  const fileRef = useRef<HTMLInputElement>(null)
  const [errors, setErrors] = useState<{ file: string; messages: string[] } | null>(null)
  const [pending, setPending] = useState<{ file: string; backup: ValidBackup } | null>(null)
  const [restorePrefs, setRestorePrefs] = useState(true)
  const [confirmReset, setConfirmReset] = useState(false)
  // Recalculated whenever the stored data or preferences change.
  const used = useMemo(() => (data && prefs ? storageBytes() : 0), [data, prefs])

  const exportBackup = () => {
    downloadJson(`supportdesk-backup-${new Date().toISOString().slice(0, 10)}.json`, createBackup(data, prefs))
    notify(`Backup exported: ${data.tickets.length} tickets, ${data.customers.length} customers, ${data.agents.length} agents.`)
  }

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow choosing the same file again
    if (!file) return
    setErrors(null)
    if (file.size > BACKUP_MAX_BYTES) return setErrors({ file: file.name, messages: [`The file is larger than ${BACKUP_MAX_BYTES / 1024 / 1024} MB.`] })
    const result = parseBackup(await file.text())
    if (!result.ok) return setErrors({ file: file.name, messages: result.errors })
    setRestorePrefs(result.settings !== null)
    setPending({ file: file.name, backup: result })
  }

  const confirmImport = () => {
    if (!pending) return
    replaceData(pending.backup.data)
    if (restorePrefs && pending.backup.settings) replacePreferences(pending.backup.settings)
    const c = pending.backup.counts
    notify(`Backup restored: ${c.tickets} tickets, ${c.customers} customers, ${c.agents} agents.`)
    setPending(null)
  }

  return (
    <div className="space-y-6">
      <Card title="Backup and restore" description="Move this demo's data between browsers or keep a copy before experimenting">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="text-sm font-medium text-slate-900">Export</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">Downloads a JSON file with all tickets, customers, agents, departments, conversations, activity and your preferences.</p>
            <Button className="mt-3" onClick={exportBackup}>
              <Download className="size-4" /> Export JSON backup
            </Button>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="text-sm font-medium text-slate-900">Import</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">The file is checked in full first. Nothing is replaced until you confirm.</p>
            <input ref={fileRef} id="backup-file" type="file" accept="application/json,.json" className="sr-only" onChange={onFile} aria-describedby={errors ? 'backup-errors' : undefined} />
            <Button className="mt-3" onClick={() => fileRef.current?.click()}>
              <Upload className="size-4" /> Import JSON backup…
            </Button>
          </div>
        </div>

        {errors && (
          <div id="backup-errors" role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <p className="flex items-center gap-1.5 font-semibold">
              <FileWarning className="size-4" /> “{errors.file}” was not imported. Your current data is unchanged.
            </p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
              {errors.messages.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      <Card title="Reset demo data" description="Start again from the original sample data">
        <p className="text-sm text-slate-600">
          Replaces every ticket, customer, agent, department, reply, note and activity with the original sample set. Your profile, theme and notification preferences are kept.
        </p>
        <Button variant="dangerGhost" className="mt-3 -ml-3" onClick={() => setConfirmReset(true)}>
          <RotateCcw className="size-4" /> Reset demo data…
        </Button>
      </Card>

      <Card title="Browser storage">
        <div className="flex items-start gap-3">
          <HardDrive className="mt-0.5 size-5 shrink-0 text-slate-400" />
          <div className="space-y-2 text-sm text-slate-600">
            <p>
              SupportDesk is using about <strong className="text-slate-900" data-testid="storage-used">{kb(used)}</strong> of this browser&apos;s local storage (browsers usually allow around 5 MB per site).
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-slate-500">
              <li>Data lives only in this browser profile on this device; there is no server or sync.</li>
              <li>Clearing site data, private/incognito windows or another browser start from fresh sample data.</li>
              <li>Two open tabs do not sync live; the last change saved wins after a refresh.</li>
              <li>Export a backup regularly if you want to keep your changes.</li>
            </ul>
          </div>
        </div>
      </Card>

      {pending && (
        <Modal
          open
          onClose={() => setPending(null)}
          title="Replace current data with this backup?"
          description={pending.file}
          footer={
            <>
              <Button onClick={() => setPending(null)}>Cancel</Button>
              <Button variant="danger" onClick={confirmImport}>Replace current data</Button>
            </>
          }
        >
          <p className="text-sm text-slate-600">
            The backup passed validation{pending.backup.exportedAt ? ` (exported ${formatDateTime(pending.backup.exportedAt)})` : ''}. Importing it <strong>replaces all current data</strong> in this browser:
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-3" data-testid="import-summary">
            {(Object.entries(pending.backup.counts) as [string, number][]).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2">
                <dt className="capitalize text-slate-500">{k}</dt>
                <dd className="font-semibold tabular-nums text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
          {pending.backup.settings && (
            <label className="mt-4 flex items-start gap-2 text-sm text-slate-700">
              <input id="restore-preferences" type="checkbox" className="mt-0.5 size-4 accent-blue-600" checked={restorePrefs} onChange={(e) => setRestorePrefs(e.target.checked)} />
              Also restore the profile, appearance and notification preferences saved in the backup
            </label>
          )}
          <p className="mt-3 text-xs text-slate-500">Tip: export a backup of the current data first if you might want it back.</p>
        </Modal>
      )}

      <ConfirmDialog
        open={confirmReset}
        tone="danger"
        title="Reset demo data?"
        message="All tickets, customers, agents, departments, replies, notes and activity will be replaced with the original sample data. Changes you made in this browser will be lost."
        confirmLabel="Reset data"
        onConfirm={() => {
          resetDemoData()
          setConfirmReset(false)
          notify('Demo data reset to the original sample set.')
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  )
}
