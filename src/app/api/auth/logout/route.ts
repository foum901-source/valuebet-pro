import { z } from 'zod'
import { revokeAllSessions, revokeSession } from '@/server/auth/session'
import { audit } from '@/server/auth/users'
import { ok, publicRoute, readJson } from '@/server/http/route'
import { clearSessionCookie } from '@/server/http/cookies'

const Body = z.object({ everywhere: z.boolean().optional() })

/** Meldet ab. Mit `{ "everywhere": true }` auf allen Geräten. Funktioniert auch mit abgelaufener Sitzung. */
export const POST = publicRoute(async ({ req, db, user, sessionId }) => {
  const body = await readJson(req, Body)
  if (user && sessionId) {
    if (body.everywhere) await revokeAllSessions(db, user.id)
    else await revokeSession(db, sessionId, user.id)
    await audit(db, user.id, body.everywhere ? 'auth.logout_all' : 'auth.logout', 'session', sessionId)
  }
  return clearSessionCookie(req, ok({ loggedOut: true }))
})
