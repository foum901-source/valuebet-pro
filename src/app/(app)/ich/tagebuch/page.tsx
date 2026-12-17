import type { Metadata } from 'next'
import { PendingArea } from '@/ui/PendingArea'

export const metadata: Metadata = { title: 'Wetttagebuch' }

export default function Page() {
  return <PendingArea title="Wetttagebuch" />
}
