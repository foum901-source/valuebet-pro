import type { Metadata } from 'next'
import { PendingArea } from '@/ui/PendingArea'

export const metadata: Metadata = { title: 'Mein Bereich' }

export default function Page() {
  return <PendingArea title="Mein Bereich" />
}
