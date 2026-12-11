import { BarChart3, Eye, EyeOff, Info, LifeBuoy, LogIn, ShieldAlert, Ticket, Users } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { FormField } from '../components/ui/FormField'
import { errorProps, inputClass } from '../components/ui/formStyles'
import { EMAIL_PATTERN } from '../lib/validation'
import { DEMO_CREDENTIALS } from '../store/auth'
import { useAuth } from '../store/useAuth'

interface FieldErrors {
  email?: string
  password?: string
}

function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {}
  if (!email.trim()) errors.email = 'Enter your email address.'
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address, e.g. name@company.com.'
  if (!password) errors.password = 'Enter your password.'
  return errors
}

const HIGHLIGHTS = [
  { icon: Ticket, text: 'Track tickets from first contact to resolution' },
  { icon: Users, text: 'Manage customers, agents and departments' },
  { icon: BarChart3, text: 'Report on workload, backlog and satisfaction' },
]

/** Where to go after signing in: the page the visitor asked for, if it is an in-app path. */
function destination(state: unknown) {
  const from = (state as { from?: unknown } | null)?.from
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && !from.startsWith('/login') ? from : '/'
}

export function LoginPage() {
  const { session, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const target = destination(location.state)

  useEffect(() => {
    document.title = 'Sign in · SupportDesk (Demo)'
    return () => {
      document.title = 'SupportDesk · Admin (Demo)'
    }
  }, [])

  if (session) return <Navigate to={target} replace />

  const attempt = (e: string, p: string) => {
    const nextErrors = validate(e, p)
    setErrors(nextErrors)
    setFormError('')
    if (nextErrors.email) return emailRef.current?.focus()
    if (nextErrors.password) return passwordRef.current?.focus()
    if (login(e, p)) {
      navigate(target, { replace: true })
    } else {
      setFormError('Incorrect email or password. Use the demo credentials shown below.')
      setPassword('')
      passwordRef.current?.focus()
    }
  }

  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    attempt(email, password)
  }

  const fillDemo = () => {
    setEmail(DEMO_CREDENTIALS.email)
    setPassword(DEMO_CREDENTIALS.password)
    setErrors({})
    setFormError('')
  }

  return (
    <div className="min-h-dvh bg-slate-50 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Brand panel (large screens) */}
      <aside className="relative hidden overflow-hidden bg-accent px-12 py-12 text-on-accent lg:flex lg:flex-col lg:justify-between" aria-label="About SupportDesk">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-on-accent/15">
            <LifeBuoy className="size-5" strokeWidth={2.2} aria-hidden />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-semibold tracking-tight">SupportDesk</span>
            <span className="block text-xs opacity-80">Admin console</span>
          </span>
        </div>
        <div className="max-w-md">
          <p className="text-2xl font-semibold leading-snug tracking-tight">Customer support and ticket management, in one admin workspace.</p>
          <ul className="mt-8 space-y-4 text-sm">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-on-accent/15">
                  <Icon className="size-4" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs opacity-80">Demo prototype · all customers, agents and tickets are fictional sample data.</p>
      </aside>

      <main className="flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-on-accent shadow-sm">
              <LifeBuoy className="size-5" strokeWidth={2.2} aria-hidden />
            </span>
            <span className="leading-tight">
              <span className="block text-base font-semibold tracking-tight text-slate-900">SupportDesk</span>
              <span className="block text-xs text-slate-500">Admin console</span>
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Sign in to SupportDesk</h1>
            <p className="mt-1 text-sm text-slate-500">Use the demo administrator account to open the admin console.</p>

            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800" data-testid="auth-notice">
              <ShieldAlert className="mt-px size-4 shrink-0" aria-hidden />
              <p>
                <strong>Frontend-only demo authentication.</strong> Credentials are checked in your browser and the session is kept in local storage. This is not real security: there is no server-side authentication or authorization.
              </p>
            </div>

            {formError && (
              <div id="login-error" role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={submit} noValidate className="mt-5 space-y-4" aria-label="Sign in">
              <FormField label="Email" htmlFor="login-email" error={errors.email}>
                <input
                  ref={emailRef}
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  placeholder="name@company.com"
                  {...errorProps('login-email', errors.email)}
                />
              </FormField>
              <FormField label="Password" htmlFor="login-password" error={errors.password}>
                <div className="relative">
                  <input
                    ref={passwordRef}
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-11`}
                    {...errorProps('login-password', errors.password)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    aria-controls="login-password"
                    className="absolute inset-y-0 right-0 mt-1 flex w-10 items-center justify-center rounded-r-lg text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                  </button>
                </div>
              </FormField>
              <Button type="submit" variant="primary" className="h-10 w-full">
                <LogIn className="size-4" aria-hidden /> Sign in
              </Button>
            </form>

            <section aria-labelledby="demo-credentials-title" className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4" data-testid="demo-credentials">
              <h2 id="demo-credentials-title" className="text-sm font-semibold text-slate-800">Demo credentials</h2>
              <dl className="mt-2 grid grid-cols-[5.5rem_1fr] gap-y-1 text-sm">
                <dt className="text-slate-500">Email</dt>
                <dd className="break-all font-mono text-slate-900">{DEMO_CREDENTIALS.email}</dd>
                <dt className="text-slate-500">Password</dt>
                <dd className="font-mono text-slate-900">{DEMO_CREDENTIALS.password}</dd>
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={fillDemo}>Fill in demo credentials</Button>
                <Button size="sm" variant="primary" onClick={() => attempt(DEMO_CREDENTIALS.email, DEMO_CREDENTIALS.password)}>
                  Sign in as demo admin
                </Button>
              </div>
            </section>

            <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
              <Info className="mt-px size-3.5 shrink-0" aria-hidden />
              There is no registration or password reset because this prototype has no backend. Signing out keeps your demo data in this browser.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
