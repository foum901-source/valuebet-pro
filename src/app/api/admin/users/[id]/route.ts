import { z } from 'zod'
import { revokeAllSessions } from '@/server/auth/session'
import { audit, createPasswordLink, setUserDisabled } from '@/server/auth/users'
import { adminRoute, readJson } from '@/server/http/route'

const Body = z.object({ action: z.enum(['disable', 'enable', 'password_link', 'revoke_sessions']) })

export const POST = adminRoute<{ id: string }>(async ({ req, db, user, params, now }) => {
  const id = z.uuid().parse(params.id)
  const { action } = await readJson(req, Body)
  switch (action) {
    case 'disable':
      await setUserDisabled(db, user, id, true)
      return { status: 'disabled' }
    case 'enable':
      await setUserDisabled(db, user, id, false)
      return { status: 'active' }
    case 'password_link':
      return { invitePath: `/einladung?token=${await createPasswordLink(db, user, id, now)}` }
    case 'revoke_sessions': {
      const revoked = await revokeAllSessions(db, id)
      await audit(db, user.id, 'user.revoke_sessions', 'user', id, { revoked })
      return { revoked }
    }
  }
})
