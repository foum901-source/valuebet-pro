'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, CircleAlert } from 'lucide-react'
import { cn } from './cn'

type Tone = 'ok' | 'error'
interface ToastItem {
  id: number
  tone: Tone
  text: string
}

const ToastContext = createContext<{ toast: (text: string, tone?: Tone) => void } | null>(null)

/** Kurze Rückmeldungen nach einer Aktion, z. B. „Gespeichert“. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seq = useRef(0)

  const toast = useCallback((text: string, tone: Tone = 'ok') => {
    const id = ++seq.current
    setItems((list) => [...list.slice(-2), { id, tone, text }])
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), tone === 'error' ? 6000 : 3200)
  }, [])

  const value = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4"
        style={{ bottom: 'calc(var(--nav-h) + var(--safe-b) + 0.75rem)' }}
      >
        {items.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex max-w-md animate-rise items-center gap-2.5 rounded-md border px-4 py-3 text-sm font-medium shadow-xl shadow-black/40',
              t.tone === 'error' ? 'border-neg/40 bg-neg-dim text-ink' : 'border-line-strong bg-raised text-ink',
            )}
          >
            {t.tone === 'error' ? <CircleAlert className="size-4 shrink-0 text-neg" aria-hidden /> : <Check className="size-4 shrink-0 text-primary" aria-hidden />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast braucht den ToastProvider')
  return ctx.toast
}
