import { useState, type FormEvent } from 'react'
import { PLANS } from '../../lib/constants'
import { cleanCustomerInput, validateCustomer, type CustomerErrors } from '../../lib/validation'
import { useAppStore } from '../../store/useAppStore'
import type { Customer, CustomerInput, CustomerPlan } from '../../types'
import { Button } from '../ui/Button'
import { FormField } from '../ui/FormField'
import { errorProps, inputClass } from '../ui/formStyles'
import { Modal } from '../ui/Modal'

interface CustomerFormModalProps {
  open: boolean
  onClose: () => void
  /** Edit this customer; omit to add a new one */
  customer?: Customer
  onSaved?: (customer: Customer, mode: 'created' | 'updated' | 'unchanged') => void
}

const EMPTY: CustomerInput = { name: '', email: '', phone: null, jobTitle: null, company: '', location: null, plan: 'Starter' }

function toInput(c: Customer): CustomerInput {
  const { name, email, phone, jobTitle, company, location, plan } = c
  return { name, email, phone, jobTitle, company, location, plan }
}

export function CustomerFormModal(props: CustomerFormModalProps) {
  return props.open ? <CustomerFormDialog {...props} /> : null
}

function CustomerFormDialog({ onClose, customer, onSaved }: CustomerFormModalProps) {
  const { data, createCustomer, updateCustomer } = useAppStore()
  const [form, setForm] = useState<CustomerInput>(() => (customer ? toInput(customer) : EMPTY))
  const [errors, setErrors] = useState<CustomerErrors>({})
  const [submitted, setSubmitted] = useState(false)

  const update = <K extends keyof CustomerInput>(key: K, value: CustomerInput[K]) => {
    const next = { ...form, [key]: value }
    setForm(next)
    if (submitted) setErrors(validateCustomer(next, data.customers, customer?.id))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    const found = validateCustomer(form, data.customers, customer?.id)
    setErrors(found)
    if (Object.keys(found).length) return
    const clean = cleanCustomerInput(form)
    if (customer) {
      const original = toInput(customer)
      const changed = (Object.keys(clean) as (keyof CustomerInput)[]).some((k) => clean[k] !== original[k])
      if (changed) updateCustomer(customer.id, clean)
      onSaved?.({ ...customer, ...clean }, changed ? 'updated' : 'unchanged')
    } else {
      onSaved?.(createCustomer(clean), 'created')
    }
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={customer ? `Edit ${customer.name}` : 'Add customer'}
      description={customer ? `${customer.id} · registered customer` : 'Fictional demo record, saved in this browser only.'}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="customer-form">
            {customer ? 'Save changes' : 'Add customer'}
          </Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Full name" htmlFor="customer-name" error={errors.name}>
            <input id="customer-name" className={inputClass} value={form.name} maxLength={80} autoComplete="off" onChange={(e) => update('name', e.target.value)} {...errorProps('customer-name', errors.name)} />
          </FormField>
          <FormField label="Job title" htmlFor="customer-title" optional>
            <input id="customer-title" className={inputClass} value={form.jobTitle ?? ''} maxLength={80} onChange={(e) => update('jobTitle', e.target.value)} />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Email" htmlFor="customer-email" error={errors.email}>
            <input id="customer-email" type="email" className={inputClass} value={form.email} maxLength={120} autoComplete="off" onChange={(e) => update('email', e.target.value)} {...errorProps('customer-email', errors.email)} />
          </FormField>
          <FormField label="Phone" htmlFor="customer-phone" optional error={errors.phone}>
            <input id="customer-phone" type="tel" className={inputClass} value={form.phone ?? ''} maxLength={24} placeholder="+1 555 0100" onChange={(e) => update('phone', e.target.value)} {...errorProps('customer-phone', errors.phone)} />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Company" htmlFor="customer-company" error={errors.company}>
            <input id="customer-company" className={inputClass} value={form.company} maxLength={80} onChange={(e) => update('company', e.target.value)} {...errorProps('customer-company', errors.company)} />
          </FormField>
          <FormField label="Location" htmlFor="customer-location" optional>
            <input id="customer-location" className={inputClass} value={form.location ?? ''} maxLength={80} placeholder="City, Country" onChange={(e) => update('location', e.target.value)} />
          </FormField>
        </div>

        <FormField label="Plan" htmlFor="customer-plan">
          <select id="customer-plan" className={inputClass} value={form.plan} onChange={(e) => update('plan', e.target.value as CustomerPlan)}>
            {PLANS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </FormField>
      </form>
    </Modal>
  )
}
