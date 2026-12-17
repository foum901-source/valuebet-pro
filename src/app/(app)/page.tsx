import type { Metadata } from 'next'
import { PendingArea } from '@/ui/PendingArea'

export const metadata: Metadata = { title: 'Home' }

export default function HomePage() {
  return <PendingArea title="Das Dashboard" />
}
