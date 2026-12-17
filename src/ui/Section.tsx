import type { ReactNode } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { cn } from './cn'

/** Abschnitt mit Überschrift; optional mit Link „Alle anzeigen“ oder eigener Aktion rechts. */
export function Section({
  title,
  href,
  hrefLabel = 'Alle',
  action,
  children,
  className,
  id,
}: {
  title: string
  href?: string
  hrefLabel?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  id?: string
}) {
  return (
    <section id={id} aria-label={title} className={cn('flex flex-col', className)}>
      <div className="mb-2 flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-[1.0625rem] font-semibold text-ink">{title}</h2>
        {href ? (
          <Link href={href} className="-mr-1 inline-flex h-9 items-center gap-0.5 rounded-sm px-1 text-sm font-semibold text-muted hover:text-ink">
            {hrefLabel}
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        ) : (
          action
        )}
      </div>
      {children}
    </section>
  )
}

/** Kennzahl: kleine Beschriftung, große Zahl in Anzeigetafel-Schrift. */
export function Stat({ label, value, sub, tone, className }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'pos' | 'neg' | 'primary'; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <span className="label truncate">{label}</span>
      <span
        className={cn(
          'display truncate text-[2rem]',
          tone === 'pos' && 'text-pos',
          tone === 'neg' && 'text-neg',
          tone === 'primary' && 'text-primary',
        )}
      >
        {value}
      </span>
      {sub && <span className="num truncate text-xs text-muted">{sub}</span>}
    </div>
  )
}
