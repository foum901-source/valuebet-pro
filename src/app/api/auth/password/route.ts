import { z } from 'zod'
import { changePassword } from '@/server/auth/users'
import { rateLimit, readJson, userRoute } from '@/server/http/route'

const Body = z.object({ current: z.string().min(1).max(200), next: z.string().min(1).max(200) })

/** Ändert das eigene Passwort und meldet alle anderen Geräte ab. */
export const POST = userRoute(async ({ req, db, user, sessionId }) => {
  rateLimit(`pw:${user.id}`, 5, 60_000)
  const body = await readJson(req, Body)
  await changePassword(db, user, { ...body, keepSessionId: sessionId })
  return { changed: true }
})
