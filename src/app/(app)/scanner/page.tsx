import type { Metadata } from 'next'
import { PendingArea } from '@/ui/PendingArea'

export const metadata: Metadata = { title: 'Value Scanner' }

export default function Page() {
  return <PendingArea title="Value Scanner" />
}
