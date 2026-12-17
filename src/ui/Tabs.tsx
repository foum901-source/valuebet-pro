'use client'

import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from './cn'

export interface TabItem<T extends string = string> {
  id: T
  label: string
  badge?: ReactNode
}

/** Tab-Leiste: seitlich scrollbar, Pfeiltasten wechseln den Tab, aktiver Tab mit Smaragd-Strich. */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
  idBase = 'tab',
}: {
  items: TabItem<T>[]
  value: T
  onChange: (id: T) => void
  label: string
  className?: string
  idBase?: string
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})

  function onKeyDown(e: KeyboardEvent) {
    const i = items.findIndex((t) => t.id === value)
    let next = i
    if (e.key === 'ArrowRight') next = (i + 1) % items.length
    else if (e.key === 'ArrowLeft') next = (i - 1 + items.length) % items.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = items.length - 1
    else return
    e.preventDefault()
    const item = items[next]!
    onChange(item.id)
    refs.current[item.id]?.focus()
    refs.current[item.id]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }

  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={cn('scroll-x flex gap-1 border-b border-line', className)}>
      {items.map((t) => {
        const active = t.id === value
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[t.id] = el
            }}
            role="tab"
            id={`${idBase}-${t.id}`}
            aria-selected={active}
            aria-controls={`${idBase}-panel-${t.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(
              'relative -mb-px inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-sm font-semibold transition-colors',
              active ? 'border-primary text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {t.label}
            {t.badge}
          </button>
        )
      })}
    </div>
  )
}

export function TabPanel({ id, active, children, idBase = 'tab', className }: { id: string; active: boolean; children: ReactNode; idBase?: string; className?: string }) {
  if (!active) return null
  return (
    <div role="tabpanel" id={`${idBase}-panel-${id}`} aria-labelledby={`${idBase}-${id}`} tabIndex={0} className={cn('outline-none', className)}>
      {children}
    </div>
  )
}

/** Umschalter für wenige, gleichrangige Optionen (z. B. Zeiträume). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
  label: string
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('scroll-x inline-flex max-w-full gap-0.5 rounded-sm border border-line bg-sunken p-0.5', className)}>
      {options.map((o) => {
        const active = o.id === value
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            className={cn(
              'h-9 shrink-0 whitespace-nowrap rounded-[6px] px-3 text-sm font-semibold transition-colors',
              active ? 'bg-raised text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]' : 'text-muted hover:text-ink',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
