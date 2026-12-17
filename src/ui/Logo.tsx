import { cn } from './cn'

/**
 * Bildmarke: Mittelkreis und Mittellinie eines Spielfelds, darüber ein „V“,
 * dessen rechter Arm wie eine steigende Kurve ausläuft und in einem Punkt (Ball / Datenpunkt) endet.
 */
export function LogoMark({ size = 32, className, title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <rect x="1" y="1" width="46" height="46" rx="12" fill="#0B121C" />
      <rect x="1.5" y="1.5" width="45" height="45" rx="11.5" stroke="#F5F7FA" strokeOpacity=".1" />
      <circle cx="24" cy="24" r="12.5" stroke="#F5F7FA" strokeOpacity=".22" strokeWidth="1.25" />
      <path d="M4 24h40" stroke="#F5F7FA" strokeOpacity=".22" strokeWidth="1.25" />
      <path d="M12.5 15.5 21.8 33.5 34.6 13.4" stroke="#00E6A0" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="35.6" cy="12" r="3.4" fill="#F5F7FA" />
    </svg>
  )
}

export function Logo({ size = 28, className, compact = false }: { size?: number; className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} />
      {!compact && (
        <span className="display text-[1.55rem] leading-none tracking-wide text-ink" style={{ fontWeight: 760 }}>
          ValueBet<span className="ml-1.5 text-primary">Pro</span>
        </span>
      )}
      <span className="sr-only">ValueBet Pro</span>
    </span>
  )
}
