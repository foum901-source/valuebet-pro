import { z } from 'zod'
import { createFirstAdmin, setupStatus, toSessionUser } from '@/server/auth/users'
import { createSession } from '@/server/auth/session'
import { clientIp, ok, publicRoute, rateLimit, readJson } from '@/server/http/route'
import { setSessionCookie } from '@/server/http/cookies'
import { pseudonymize } from '@/server/secrets'

/** Sagt nur, ob die Ersteinrichtung noch aussteht und freigeschaltet ist. */
export const GET = publicRoute(async ({ db }) => setupStatus(db))

const Body = z.object({
  setupToken: z.string().min(1).max(300),
  username: z.string().min(1).max(64),
  displayName: z.string().min(1).max(80),
  password: z.string().min(1).max(200),
})

export const POST = publicRoute(async ({ req, db, now }) => {
  const ip = clientIp(req)
  rateLimit(`setup:${ip}`, 10, 60_000)
  const body = await readJson(req, Body)
  const row = await createFirstAdmin(db, body, now)
  const session = await createSession(db, row.id, { userAgent: req.headers.get('user-agent'), ipHash: await pseudonymize(db, ip) }, now)
  return setSessionCookie(req, ok({ user: toSessionUser(row) }, { status: 201 }), session.token, session.expiresAt)
})
