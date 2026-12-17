import { z } from 'zod'
import { acceptInvite, inviteInfo } from '@/server/auth/users'
import { HttpError } from '@/server/http/errors'
import { clientIp, ok, publicRoute, rateLimit, readJson, readQuery } from '@/server/http/route'
import { setSessionCookie } from '@/server/http/cookies'
import { pseudonymize } from '@/server/secrets'

const Query = z.object({ token: z.string().min(20).max(200) })

/** Zeigt, für wen ein Einladungs- oder Rücksetzlink gilt (ohne ihn zu verbrauchen). */
export const GET = publicRoute(async ({ req, db, now }) => {
  rateLimit(`invite:${clientIp(req)}`, 30, 60_000)
  const { token } = readQuery(req, Query)
  const info = await inviteInfo(db, token, now)
  if (!info) throw new HttpError(410, 'invite_invalid', 'Dieser Link ist ungültig oder abgelaufen. Bitte um einen neuen Link bitten.')
  return info
})

const Body = z.object({ token: z.string().min(20).max(200), password: z.string().min(1).max(200) })

export const POST = publicRoute(async ({ req, db, now }) => {
  const ip = clientIp(req)
  rateLimit(`invite:${ip}`, 10, 60_000)
  const body = await readJson(req, Body)
  const result = await acceptInvite(db, { ...body, ipHash: await pseudonymize(db, ip), userAgent: req.headers.get('user-agent') }, now)
  return setSessionCookie(req, ok({ user: result.user }), result.token, result.expiresAt)
})
