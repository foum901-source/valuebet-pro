import { z } from 'zod'
import { login } from '@/server/auth/users'
import { clientIp, ok, publicRoute, rateLimit, readJson } from '@/server/http/route'
import { setSessionCookie } from '@/server/http/cookies'
import { pseudonymize } from '@/server/secrets'

const Body = z.object({ username: z.string().min(1).max(64), password: z.string().min(1).max(200) })

export const POST = publicRoute(async ({ req, db, now }) => {
  const ip = clientIp(req)
  rateLimit(`login:${ip}`, 20, 60_000)
  const body = await readJson(req, Body)
  const result = await login(
    db,
    { ...body, ipHash: await pseudonymize(db, ip), userAgent: req.headers.get('user-agent') },
    now,
  )
  return setSessionCookie(req, ok({ user: result.user }), result.token, result.expiresAt)
})
