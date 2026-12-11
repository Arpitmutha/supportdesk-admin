/** Neutral placeholders shown while a page or chart chunk loads. */
export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl border border-slate-200 bg-white motion-reduce:animate-none ${className}`} aria-hidden />
}

export function PageSkeleton() {
  return (
    <div role="status" aria-live="polite" data-loading className="space-y-6">
      <span className="sr-only">Loading page…</span>
      <div className="space-y-2" aria-hidden>
        <div className="h-3 w-32 rounded bg-slate-200" />
        <div className="h-7 w-56 rounded bg-slate-200" />
      </div>
      <SkeletonBlock className="h-24" />
      <SkeletonBlock className="h-72" />
    </div>
  )
}

export function ChartSkeleton({ className = 'h-80' }: { className?: string }) {
  return (
    <div role="status" data-loading className={className}>
      <span className="sr-only">Loading chart…</span>
      <SkeletonBlock className="h-full" />
    </div>
  )
}
