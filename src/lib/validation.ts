import type { Agent, AgentInput, Customer, CustomerInput } from '../types'
import { CAPACITY_RANGE } from './constants'

/** Pragmatic email check: one @, no spaces, a dot in the domain. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
/** Digits, spaces and common phone punctuation; 7–15 digits in total. */
const PHONE_PATTERN = /^\+?[\d\s().-]+$/

export const normalizeEmail = (email: string) => email.trim().toLowerCase()

function emailError(email: string, others: { id: string; email: string }[], selfId: string | undefined, who: string): string | undefined {
  const value = normalizeEmail(email)
  if (!value) return 'Enter an email address.'
  if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email address, e.g. name@company.com.'
  const clash = others.find((o) => o.id !== selfId && normalizeEmail(o.email) === value)
  if (clash) return `This email already belongs to ${who} ${clash.id}.`
  return undefined
}

export type CustomerErrors = Partial<Record<'name' | 'email' | 'company' | 'phone', string>>

export function validateCustomer(input: CustomerInput, customers: Customer[], selfId?: string): CustomerErrors {
  const errors: CustomerErrors = {}
  if (input.name.trim().length < 2) errors.name = 'Enter the customer’s full name.'
  if (input.company.trim().length < 2) errors.company = 'Enter the company name.'
  const email = emailError(input.email, customers, selfId, 'customer')
  if (email) errors.email = email
  if (input.phone) {
    const digits = input.phone.replace(/\D/g, '').length
    if (!PHONE_PATTERN.test(input.phone) || digits < 7 || digits > 15) errors.phone = 'Enter a valid phone number (7–15 digits).'
  }
  return errors
}

export type AgentErrors = Partial<Record<'name' | 'email' | 'team' | 'capacity', string>>

export function capacityError(capacity: number): string | undefined {
  if (!Number.isInteger(capacity) || capacity < CAPACITY_RANGE.min || capacity > CAPACITY_RANGE.max) {
    return `Capacity must be a whole number from ${CAPACITY_RANGE.min} to ${CAPACITY_RANGE.max}.`
  }
  return undefined
}

export function validateAgent(input: AgentInput, agents: Agent[], selfId?: string): AgentErrors {
  const errors: AgentErrors = {}
  if (input.name.trim().length < 2) errors.name = 'Enter the agent’s full name.'
  const email = emailError(input.email, agents, selfId, 'agent')
  if (email) errors.email = email
  if (!input.team) errors.team = 'Choose a department.'
  const capacity = capacityError(input.capacity)
  if (capacity) errors.capacity = capacity
  return errors
}

/** Trims text fields and turns empty optional fields into null. */
export function cleanCustomerInput(input: CustomerInput): CustomerInput {
  const optional = (v: string | null) => (v && v.trim() ? v.trim() : null)
  return {
    ...input,
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    company: input.company.trim(),
    phone: optional(input.phone),
    jobTitle: optional(input.jobTitle),
    location: optional(input.location),
  }
}

export function cleanAgentInput(input: AgentInput): AgentInput {
  return { ...input, name: input.name.trim(), email: normalizeEmail(input.email) }
}
