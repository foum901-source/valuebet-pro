import type { Metadata } from 'next'
import { PendingArea } from '@/ui/PendingArea'

export const metadata: Metadata = { title: 'Value AI' }

export default function Page() {
  return <PendingArea title="Value AI" />
}
