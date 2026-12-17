'use client'

import type { ReactNode } from 'react'
import { Drawer } from 'vaul'
import { X } from 'lucide-react'
import { cn } from './cn'

/**
 * Bottom Sheet (mobil von unten, wegwischbar; auf großen Bildschirmen als zentriertes Blatt).
 * Fokus wird gefangen, Escape schließt, der Hintergrund scrollt nicht mit.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'md' | 'lg'
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/65" />
        <Drawer.Content
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full flex-col rounded-t-lg border border-b-0 border-line-strong bg-surface outline-none',
            size === 'lg' ? 'max-w-3xl' : 'max-w-xl',
          )}
        >
          <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line-strong" aria-hidden />
          <div className="flex shrink-0 items-start gap-3 px-5 pb-3 pt-3">
            <div className="min-w-0 flex-1">
              <Drawer.Title className="text-lg font-semibold text-ink">{title}</Drawer.Title>
              {description ? (
                <Drawer.Description className="mt-0.5 text-sm text-muted">{description}</Drawer.Description>
              ) : (
                <Drawer.Description className="sr-only">{title}</Drawer.Description>
              )}
            </div>
            <Drawer.Close
              aria-label="Schließen"
              className="tap -mr-2 -mt-1 inline-flex items-center justify-center rounded-sm text-muted hover:bg-raised hover:text-ink"
            >
              <X className="size-5" aria-hidden />
            </Drawer.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
          {footer && (
            <div className="shrink-0 border-t border-line bg-surface px-5 pt-3" style={{ paddingBottom: 'calc(0.75rem + var(--safe-b))' }}>
              {footer}
            </div>
          )}
          {!footer && <div style={{ height: 'var(--safe-b)' }} aria-hidden />}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
