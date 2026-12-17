import { z } from 'zod'
import { updateProfile } from '@/server/auth/users'
import { __clearSessionCacheForTests as clearSessionCache } from '@/server/auth/session'
import { readJson, userRoute } from '@/server/http/route'

const Body = z.object({
  displayName: z.string().min(1).max(80).optional(),
  avatarColor: z.string().max(7).optional(),
  avatarImage: z.string().max(90_000).nullable().optional(),
})

export const PATCH = userRoute(async ({ req, db, user }) => {
  const updated = await updateProfile(db, user, await readJson(req, Body, 120_000))
  clearSessionCache() // damit der neue Name sofort überall erscheint
  return { user: updated }
})
