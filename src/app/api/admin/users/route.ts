import { z } from 'zod'
import { inviteUser, listUsers, MAX_USERS } from '@/server/auth/users'
import { adminRoute, readJson } from '@/server/http/route'

export const GET = adminRoute(async ({ db }) => ({ users: await listUsers(db), maxUsers: MAX_USERS }))

const Body = z.object({
  username: z.string().min(1).max(64),
  displayName: z.string().min(1).max(80),
  role: z.enum(['admin', 'member']).optional(),
})

/** Legt ein Konto an und liefert einmalig den Pfad des Einladungslinks. */
export const POST = adminRoute(async ({ req, db, user, now }) => {
  const result = await inviteUser(db, user, await readJson(req, Body), now)
  return { user: result.user, invitePath: `/einladung?token=${result.inviteToken}` }
})
