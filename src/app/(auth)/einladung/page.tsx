import type { Metadata } from 'next'
import { getDb } from '@/server/db'
import { inviteInfo } from '@/server/auth/users'
import { InviteForm } from '@/features/auth/InviteForm'
import { ErrorState } from '@/ui/States'

export const metadata: Metadata = { title: 'Einladung', referrer: 'no-referrer' }

export default async function InvitePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  const invalid = (
    <ErrorState title="Dieser Link gilt nicht mehr" message="Er ist abgelaufen oder wurde schon benutzt. Bitte den Administrator um einen neuen Link." />
  )
  if (!token || token.length < 20 || token.length > 200) return invalid
  let info
  try {
    info = await inviteInfo(await getDb(), token)
  } catch {
    return <ErrorState title="Die Datenbank ist nicht erreichbar" message="Bitte in ein paar Minuten erneut versuchen." />
  }
  if (!info) return invalid
  return <InviteForm token={token} username={info.username} displayName={info.displayName} purpose={info.purpose} />
}
