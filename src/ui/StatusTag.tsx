import { BadgeCheck, Ban, CircleHelp, Clock, Sigma, Waves } from 'lucide-react'
import { DATA_STATUS_HINT, DATA_STATUS_LABEL, type DataStatus, type Provenance } from '@/lib/domain'
import { formatAge } from '@/lib/time'
import { cn } from './cn'

/**
 * Kennzeichnung des Datenstatus. Farbe UND Symbol tragen die Bedeutung,
 * damit sie auch ohne Farbsehen unterscheidbar bleibt.
 */
const STYLE: Record<DataStatus, string> = {
  live: 'bg-primary-dim text-primary border-primary/40',
  confirmed: 'bg-raised text-ink border-line-strong',
  calculated: 'bg-secondary-dim text-secondary-soft border-secondary/40',
  estimated: 'bg-transparent text-secondary-soft border-secondary/50 border-dashed',
  stale: 'bg-warn-dim text-warn border-warn/40',
  unconfirmed: 'bg-transparent text-warn border-warn/50 border-dashed',
  unavailable: 'bg-transparent text-faint border-line-strong',
}

function Glyph({ status }: { status: DataStatus }) {
  const c = 'size-3 shrink-0'
  switch (status) {
    case 'live':
      return <span className="size-1.5 shrink-0 animate-pulse-dot rounded-full bg-primary" aria-hidden />
    case 'confirmed':
      return <BadgeCheck className={c} aria-hidden />
    case 'calculated':
      return <Sigma className={c} aria-hidden />
    case 'estimated':
      return <Waves className={c} aria-hidden />
    case 'stale':
      return <Clock className={c} aria-hidden />
    case 'unconfirmed':
      return <CircleHelp className={c} aria-hidden />
    case 'unavailable':
      return <Ban className={c} aria-hidden />
  }
}

export function StatusTag({ status, className }: { status: DataStatus; className?: string }) {
  return (
    <span
      title={DATA_STATUS_HINT[status]}
      className={cn(
        'inline-flex h-5 items-center gap-1 rounded-xs border px-1.5 text-[0.625rem] font-bold leading-none tracking-[0.06em]',
        STYLE[status],
        className,
      )}
    >
      <Glyph status={status} />
      {DATA_STATUS_LABEL[status]}
    </span>
  )
}

/** Quelle und Alter eines Datenblocks, z. B. „BESTÄTIGT · OpenLigaDB · vor 40 s“. */
export function Freshness({ provenance, now, className }: { provenance: Provenance; now?: Date; className?: string }) {
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted', className)}>
      <StatusTag status={provenance.status} />
      <span>{provenance.providerLabel}</span>
      {provenance.fetchedAt && (
        <time dateTime={provenance.fetchedAt} className="num text-faint">
          {formatAge(provenance.fetchedAt, now)}
        </time>
      )}
      {provenance.note && <span className="text-faint">{provenance.note}</span>}
    </span>
  )
}
