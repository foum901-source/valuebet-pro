import type { ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
import { cn } from './cn'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden />
}

export function SkeletonRows({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('flex flex-col', className)} role="status" aria-label="Wird geladen">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="hairline-b flex items-center gap-3 py-3.5">
          <Skeleton className="h-4 w-10" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-4 w-2/5" />
          </div>
          <Skeleton className="h-8 w-8" />
        </div>
      ))}
    </div>
  )
}

/** Leerer Zustand: sagt, was hier erscheinen wird, und bietet den nächsten Schritt an. */
export function EmptyState({ icon, title, children, action, className }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      {icon && <div className="mb-4 flex size-12 items-center justify-center rounded-full border border-line-strong text-muted">{icon}</div>}
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Fehlerzustand: benennt, was nicht geklappt hat, und wie es weitergeht. */
export function ErrorState({ title = 'Das hat nicht geklappt', message, action, className }: { title?: string; message: string; action?: ReactNode; className?: string }) {
  return (
    <div role="alert" className={cn('flex items-start gap-3 rounded-md border border-neg/30 bg-neg-dim/60 p-4', className)}>
      <CircleAlert className="mt-0.5 size-5 shrink-0 text-neg" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-sm text-muted">{message}</p>
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  )
}

export function Notice({ tone = 'info', children, className }: { tone?: 'info' | 'warn'; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'rounded-md border px-4 py-3 text-sm',
        tone === 'warn' ? 'border-warn/30 bg-warn-dim/60 text-ink' : 'border-secondary/30 bg-secondary-dim/50 text-ink',
        className,
      )}
    >
      {children}
    </div>
  )
}
