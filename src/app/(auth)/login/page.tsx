import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getDb } from '@/server/db'
import { DbNotConfiguredError } from '@/server/db/types'
import { setupStatus } from '@/server/auth/users'
import { getCurrentSession } from '@/server/auth/current'
import { LoginForm } from '@/features/auth/LoginForm'
import { ErrorState } from '@/ui/States'

export const metadata: Metadata = { title: 'Anmelden' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams

  let needsSetup = false
  try {
    const db = await getDb()
    needsSetup = (await setupStatus(db)).needed
  } catch (err) {
    if (err instanceof DbNotConfiguredError) {
      return (
        <ErrorState
          title="Die Datenbank ist noch nicht eingerichtet"
          message="In Vercel fehlt die Variable DATABASE_URL. Sobald sie hinterlegt und die App neu gebaut ist, erscheint hier die Anmeldung."
        />
      )
    }
    return <ErrorState title="Die Datenbank ist nicht erreichbar" message="Bitte in ein paar Minuten erneut versuchen. Hält das an, zeigt der Vercel-Log die Ursache." />
  }
  if (needsSetup) redirect('/einrichtung')
  if (await getCurrentSession()) redirect('/')

  return <LoginForm next={next} />
}
