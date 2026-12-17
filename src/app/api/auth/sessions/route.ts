import { z } from 'zod'
import { listSessions, revokeSession } from '@/server/auth/session'
import { notFound } from '@/server/http/errors'
import { readQuery, userRoute } from '@/server/http/route'

/** Eigene aktive Sitzungen (Geräte). */
export const GET = userRoute(async ({ db, user, sessionId }) => ({ sessions: await listSessions(db, user.id, sessionId) }))

const Query = z.object({ id: z.uuid() })

/** Beendet eine eigene Sitzung auf einem anderen Gerät. */
export const DELETE = userRoute(async ({ req, db, user }) => {
  const { id } = readQuery(req, Query)
  if (!(await revokeSession(db, id, user.id))) throw notFound('Sitzung nicht gefunden.')
  return { revoked: true }
})
