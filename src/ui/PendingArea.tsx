import { Hourglass } from 'lucide-react'
import { EmptyState } from './States'

/** Ehrlicher Platzhalter für einen Bereich, der noch nicht umgesetzt ist. */
export function PendingArea({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <EmptyState icon={<Hourglass className="size-5" aria-hidden />} title={`${title} ist noch nicht umgesetzt`}>
      {children ?? 'Dieser Bereich folgt in einem der nächsten Arbeitsschritte. Der aktuelle Stand steht in docs/PROJECT_STATUS.md.'}
    </EmptyState>
  )
}
