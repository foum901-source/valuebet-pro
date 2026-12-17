import { redirect } from 'next/navigation'
import { getCurrentSession } from '@/server/auth/current'
import { AppShell } from '@/features/shell/AppShell'
import { Providers } from '@/features/shell/Providers'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getCurrentSession()
  if (!session) redirect('/login')
  const demo = process.env.VBP_DEMO === '1' && process.env.VERCEL_ENV !== 'production'
  return (
    <Providers user={session.user}>
      <AppShell demo={demo}>{children}</AppShell>
    </Providers>
  )
}
