import { Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface DebouncedSearchInputProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  delay?: number
  className?: string
}

/**
 * A search box that owns its text and reports it after a short pause.
 *
 * Binding an input straight to URL state drops keystrokes: React Router applies URL
 * updates in a transition, so between keys the input re-renders with the stale URL value.
 * Local state keeps typing instant; `value` still wins when it changes from outside
 * (e.g. "Clear filters" or a global-search link).
 */
export function DebouncedSearchInput({ id, label, value, onChange, placeholder, delay = 200, className = '' }: DebouncedSearchInputProps) {
  const [text, setText] = useState(value)
  const lastSent = useRef(value)
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  })

  // Adopt changes made elsewhere — but not echoes of what this input already sent.
  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value
      setText(value)
    }
  }, [value])

  useEffect(() => {
    if (text === lastSent.current) return
    const timer = window.setTimeout(() => {
      lastSent.current = text
      onChangeRef.current(text)
    }, delay)
    return () => window.clearTimeout(timer)
  }, [text, delay])

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <input
        id={id}
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-3 focus:ring-blue-100"
      />
    </div>
  )
}
