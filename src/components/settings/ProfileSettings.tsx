import { Info } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { validateProfile, type ProfileErrors } from '../../lib/validation'
import { DEFAULT_PROFILE, type AdminProfile } from '../../store/preferences'
import { usePreferences } from '../../store/usePreferences'
import { useLayout } from '../layout/layoutContext'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { FormField } from '../ui/FormField'
import { errorProps, inputClass } from '../ui/formStyles'

const clean = (p: AdminProfile): AdminProfile => ({
  name: p.name.trim().replace(/\s+/g, ' '),
  email: p.email.trim().toLowerCase(),
  jobTitle: p.jobTitle.trim(),
  initials: p.initials.trim().toUpperCase(),
})
const same = (a: AdminProfile, b: AdminProfile) => (Object.keys(a) as (keyof AdminProfile)[]).every((k) => a[k] === b[k])

export function ProfileSettings() {
  const { prefs, updateProfile } = usePreferences()
  const { notify } = useLayout()
  const saved = prefs.profile
  const [form, setForm] = useState<AdminProfile>(saved)
  const [errors, setErrors] = useState<ProfileErrors>({})
  const dirty = !same(clean(form), saved)

  const update = (key: keyof AdminProfile, value: string) => {
    const next = { ...form, [key]: value }
    setForm(next)
    if (Object.keys(errors).length) setErrors(validateProfile(next))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = validateProfile(form)
    setErrors(found)
    if (Object.keys(found).length) return
    const next = clean(form)
    updateProfile(next)
    setForm(next)
    notify('Profile saved. New activity will show your updated name.')
  }

  return (
    <Card title="Admin profile" description="How you appear in the top bar and in new ticket activity">
      <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs leading-relaxed text-blue-800">
        <Info className="mt-px size-4 shrink-0" />
        <p>This is a <strong>local demo profile</strong>, not an authenticated account. It is stored only in this browser. Editing it does not change the demo sign-in credentials.</p>
      </div>

      <form id="profile-form" onSubmit={submit} noValidate className="space-y-4">
        <div className="flex items-center gap-3">
          <Avatar name={form.name || '?'} label={form.initials} size="md" className="size-12 text-base" />
          <div className="text-xs text-slate-500">
            <p className="font-medium text-slate-700">Avatar preview</p>
            <p>Uses your initials. Set custom initials below or leave them empty.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Display name" htmlFor="profile-name" error={errors.name}>
            <input id="profile-name" className={inputClass} value={form.name} maxLength={60} autoComplete="name" onChange={(e) => update('name', e.target.value)} {...errorProps('profile-name', errors.name)} />
          </FormField>
          <FormField label="Email address" htmlFor="profile-email" error={errors.email}>
            <input id="profile-email" type="email" className={inputClass} value={form.email} maxLength={120} autoComplete="email" onChange={(e) => update('email', e.target.value)} {...errorProps('profile-email', errors.email)} />
          </FormField>
          <FormField label="Job title" htmlFor="profile-title" error={errors.jobTitle} optional>
            <input id="profile-title" className={inputClass} value={form.jobTitle} maxLength={60} onChange={(e) => update('jobTitle', e.target.value)} {...errorProps('profile-title', errors.jobTitle)} />
          </FormField>
          <FormField label="Avatar initials" htmlFor="profile-initials" error={errors.initials} optional hint="1–3 letters; empty uses your name.">
            <input id="profile-initials" className={`${inputClass} uppercase`} value={form.initials} maxLength={3} onChange={(e) => update('initials', e.target.value)} {...errorProps('profile-initials', errors.initials)} />
          </FormField>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <Button variant="primary" type="submit" disabled={!dirty}>Save changes</Button>
          <Button
            onClick={() => {
              setForm(saved)
              setErrors({})
            }}
            disabled={!dirty}
          >
            Discard changes
          </Button>
          <Button
            variant="ghost"
            className="sm:ml-auto"
            disabled={same(saved, DEFAULT_PROFILE)}
            onClick={() => {
              updateProfile({ ...DEFAULT_PROFILE })
              setForm({ ...DEFAULT_PROFILE })
              setErrors({})
              notify('Profile reset to the demo defaults.')
            }}
          >
            Reset to defaults
          </Button>
        </div>
      </form>
    </Card>
  )
}
