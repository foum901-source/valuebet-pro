import type { ReactNode } from 'react'

/**
 * Bühne für Anmeldung, Ersteinrichtung und Einladung: Rasen bei Nacht,
 * darüber zeichnet sich einmalig die Bildmarke (Mittelkreis → V → Ball).
 */
export function AuthStage({ children }: { children: ReactNode }) {
  return (
    <div className="pitch-stage flex min-h-dvh flex-col items-center px-5 pb-8" style={{ paddingTop: 'max(2.5rem, calc(var(--safe-t) + 1.5rem))' }}>
      <div className="flex w-full max-w-sm flex-1 flex-col justify-center">
        <div className="mb-8 flex flex-col items-center gap-4">
          <svg width="76" height="76" viewBox="0 0 48 48" fill="none" role="img" aria-label="ValueBet Pro" className="vbp-mark">
            <rect x="1" y="1" width="46" height="46" rx="12" fill="#0B121C" />
            <rect x="1.5" y="1.5" width="45" height="45" rx="11.5" stroke="#F5F7FA" strokeOpacity=".12" />
            <circle className="vbp-mark-circle" cx="24" cy="24" r="12.5" stroke="#F5F7FA" strokeOpacity=".24" strokeWidth="1.25" pathLength={1} />
            <path className="vbp-mark-line" d="M4 24h40" stroke="#F5F7FA" strokeOpacity=".24" strokeWidth="1.25" pathLength={1} />
            <path className="vbp-mark-v" d="M12.5 15.5 21.8 33.5 34.6 13.4" stroke="#00E6A0" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
            <circle className="vbp-mark-ball" cx="35.6" cy="12" r="3.4" fill="#F5F7FA" />
          </svg>
          <p className="display text-[2.5rem] tracking-wide text-ink" style={{ fontWeight: 760 }}>
            ValueBet<span className="ml-2 text-primary">Pro</span>
          </p>
        </div>
        <div className="rounded-lg border border-line-strong bg-surface/92 p-6 shadow-2xl shadow-black/50 backdrop-blur-sm">{children}</div>
      </div>
      <p className="mt-8 text-center text-xs font-semibold text-muted">18+ | Keine Wettberatung</p>
      <p className="mt-1 text-center text-xs text-faint">Private Anwendung für vier Personen. Keine öffentliche Registrierung.</p>
      <style>{`
        .vbp-mark-circle, .vbp-mark-line, .vbp-mark-v { stroke-dasharray: 1; stroke-dashoffset: 1; animation: vbp-draw .7s cubic-bezier(.16,1,.3,1) forwards; }
        .vbp-mark-line { animation-delay: .15s; }
        .vbp-mark-v { animation-duration: .6s; animation-delay: .45s; }
        .vbp-mark-ball { transform-box: fill-box; transform-origin: center; transform: scale(0); animation: vbp-pop .45s cubic-bezier(.34,1.56,.64,1) .95s forwards; }
        @keyframes vbp-draw { to { stroke-dashoffset: 0; } }
        @keyframes vbp-pop { to { transform: scale(1); } }
        @media (prefers-reduced-motion: reduce) {
          .vbp-mark-circle, .vbp-mark-line, .vbp-mark-v { stroke-dashoffset: 0; animation: none; }
          .vbp-mark-ball { transform: none; animation: none; }
        }
      `}</style>
    </div>
  )
}
