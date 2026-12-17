'use client'

import { useState } from 'react'
import { cn } from './cn'

/**
 * Vereinswappen. Kommt kein Bild (oder lädt es nicht), erscheint ein neutrales
 * Schild mit dem Kürzel – nie ein Platzhalterbild, das wie ein echtes Wappen wirkt.
 */
export function Crest({ name, abbr, src, size = 28, className }: { name: string; abbr?: string | null; src?: string | null; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false)
  const short = (abbr || name).replace(/[^\p{L}\p{N}]/gu, '').slice(0, 3).toUpperCase()
  if (!src || failed) {
    return (
      <span
        aria-hidden
        className={cn('inline-flex shrink-0 items-center justify-center rounded-[28%] border border-line-strong bg-raised font-bold text-muted', className)}
        style={{ width: size, height: size, fontSize: Math.max(8, Math.round(size * 0.3)) }}
      >
        {short}
      </span>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn('shrink-0 object-contain', className)}
      style={{ width: size, height: size }}
    />
  )
}
