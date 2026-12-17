import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getDb } from '@/server/db'
import { setupStatus } from '@/server/auth/users'
import { SetupForm } from '@/features/auth/SetupForm'
import { ErrorState, Notice } from '@/ui/States'

export const metadata: Metadata = { title: 'Ersteinrichtung' }

export default async function SetupPage() {
  let status
  try {
    status = await setupStatus(await getDb())
  } catch {
    return <ErrorState title="Die Datenbank ist noch nicht eingerichtet" message="In Vercel fehlt die Variable DATABASE_URL oder die Datenbank ist nicht erreichbar." />
  }
  if (!status.needed) redirect('/login')

  if (!status.tokenConfigured) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-xl font-semibold text-ink">Ersteinrichtung</h1>
        <Notice tone="warn">
          Die Einrichtung ist noch gesperrt. Lege in Vercel unter „Settings → Environment Variables“ die Variable <strong>SETUP_TOKEN</strong> an
          (ein eigener Satz mit mindestens 16 Zeichen), baue die App neu und lade diese Seite erneut.
        </Notice>
        <p className="text-sm text-muted">Der Code verhindert, dass jemand Fremdes das erste Konto anlegt. Nach der Einrichtung wird er nicht mehr gebraucht.</p>
      </div>
    )
  }
  return <SetupForm />
}
