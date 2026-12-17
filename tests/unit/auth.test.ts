import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createPgliteDb } from '@/server/db/pglite'
import { hashPassword, passwordProblem, verifyPassword } from '@/server/auth/password'
import {
  __clearSessionCacheForTests,
  createSession,
  listSessions,
  revokeAllSessions,
  revokeSession,
  validateSessionToken,
} from '@/server/auth/session'
import {
  acceptInvite,
  changePassword,
  createFirstAdmin,
  createPasswordLink,
  inviteInfo,
  inviteUser,
  listUsers,
  login,
  MAX_USERS,
  setUserDisabled,
  setupStatus,
  toSessionUser,
} from '@/server/auth/users'
import { HttpError } from '@/server/http/errors'

let db: Awaited<ReturnType<typeof createPgliteDb>>
const SETUP = 'ein-langer-einrichtungscode-123'
const PW = 'Korrekt-Pferd-Batterie-9'

async function reset() {
  await db.query(`truncate vbp.users, vbp.login_attempts, vbp.audit_log cascade`)
  __clearSessionCacheForTests()
}

async function makeAdmin() {
  process.env.SETUP_TOKEN = SETUP
  return createFirstAdmin(db, { setupToken: SETUP, username: 'Noah', displayName: 'Noah', password: PW })
}

const status = async (p: Promise<unknown>) => {
  try {
    await p
    return 200
  } catch (e) {
    if (e instanceof HttpError) return e.status
    throw e
  }
}

beforeAll(async () => {
  db = await createPgliteDb()
})
afterAll(async () => {
  await db.close()
})
beforeEach(reset)

describe('Passwörter', () => {
  it('speichert nur einen scrypt-Hash und prüft ihn korrekt', async () => {
    const hash = await hashPassword(PW)
    expect(hash).toMatch(/^scrypt\$32768\$8\$3\$/)
    expect(hash).not.toContain(PW)
    expect(await verifyPassword(PW, hash)).toBe(true)
    expect(await verifyPassword(`${PW}x`, hash)).toBe(false)
    expect(await verifyPassword(PW, null)).toBe(false)
  })

  it('verlangt ausreichend starke Passwörter', () => {
    expect(passwordProblem('kurz')).toMatch(/mindestens 12/)
    expect(passwordProblem('aaaaaaaaaaaaaa')).toMatch(/zu wenigen verschiedenen/)
    expect(passwordProblem('passwort1234')).toMatch(/zu verbreitet/)
    expect(passwordProblem('noah-ist-der-beste', 'Noah')).toMatch(/Benutzernamen/)
    expect(passwordProblem(PW, 'Noah')).toBeNull()
  })
})

describe('Ersteinrichtung', () => {
  it('ist ohne SETUP_TOKEN gesperrt', async () => {
    delete process.env.SETUP_TOKEN
    expect(await setupStatus(db)).toEqual({ needed: true, tokenConfigured: false })
    expect(await status(createFirstAdmin(db, { setupToken: 'x', username: 'Noah', displayName: 'Noah', password: PW }))).toBe(503)
  })

  it('lehnt einen falschen Code ab und sperrt nach fünf Fehlversuchen', async () => {
    process.env.SETUP_TOKEN = SETUP
    for (let i = 0; i < 5; i++) {
      expect(await status(createFirstAdmin(db, { setupToken: 'falsch', username: 'Noah', displayName: 'Noah', password: PW }))).toBe(403)
    }
    expect(await status(createFirstAdmin(db, { setupToken: SETUP, username: 'Noah', displayName: 'Noah', password: PW }))).toBe(429)
  })

  it('legt genau ein Admin-Konto an und ist danach geschlossen', async () => {
    const admin = await makeAdmin()
    expect(admin.role).toBe('admin')
    expect(await setupStatus(db)).toEqual({ needed: false, tokenConfigured: true })
    expect(await status(createFirstAdmin(db, { setupToken: SETUP, username: 'Zwei', displayName: 'Zwei', password: PW }))).toBe(409)
  })
})

describe('Anmeldung und Sitzungen', () => {
  it('meldet an, liefert ein Token und findet die Sitzung wieder', async () => {
    await makeAdmin()
    const res = await login(db, { username: 'noah', password: PW })
    expect(res.user.username).toBe('Noah')
    const s = await validateSessionToken(db, res.token, { fresh: true })
    expect(s?.user.id).toBe(res.user.id)
    // In der Datenbank liegt nur der Hash, nie das Token.
    const row = await db.one<{ token_hash: string }>(`select token_hash from vbp.sessions where id = $1`, [res.sessionId])
    expect(row!.token_hash).not.toBe(res.token)
    expect(row!.token_hash).toHaveLength(64)
  })

  it('gibt bei falschem Passwort und unbekanntem Konto dieselbe Meldung', async () => {
    await makeAdmin()
    const err = async (username: string) => {
      try {
        await login(db, { username, password: 'falsches-passwort-1' })
      } catch (e) {
        return (e as HttpError).message
      }
    }
    expect(await err('noah')).toBe(await err('gibtsnicht'))
  })

  it('sperrt nach fünf Fehlversuchen für 15 Minuten und gibt danach wieder frei', async () => {
    await makeAdmin()
    const t0 = new Date('2026-12-17T20:00:00Z')
    for (let i = 0; i < 5; i++) {
      expect(await status(login(db, { username: 'noah', password: 'falsch-falsch-1' }, new Date(t0.getTime() + i * 1000)))).toBe(401)
    }
    // Auch das richtige Passwort hilft während der Sperre nicht.
    expect(await status(login(db, { username: 'noah', password: PW }, new Date(t0.getTime() + 60_000)))).toBe(429)
    expect(await status(login(db, { username: 'noah', password: PW }, new Date(t0.getTime() + 16 * 60_000)))).toBe(200)
  })

  it('lässt abgelaufene und widerrufene Sitzungen nicht mehr zu', async () => {
    const admin = await makeAdmin()
    const t0 = new Date('2026-12-01T10:00:00Z')
    const s = await createSession(db, admin.id, {}, t0)
    expect(await validateSessionToken(db, s.token, { fresh: true, now: new Date('2026-12-20T10:00:00Z') })).not.toBeNull()
    // Nach der Nutzung am 20.12. gilt sie 30 Tage weiter, danach nicht mehr.
    expect(await validateSessionToken(db, s.token, { fresh: true, now: new Date('2027-01-25T10:00:00Z') })).toBeNull()

    const s2 = await createSession(db, admin.id)
    expect(await revokeSession(db, s2.sessionId, admin.id)).toBe(true)
    expect(await validateSessionToken(db, s2.token, { fresh: true })).toBeNull()
  })

  it('verlängert eine Sitzung nie über die absolute Obergrenze von 180 Tagen', async () => {
    const admin = await makeAdmin()
    const t0 = new Date('2026-01-01T00:00:00Z')
    const s = await createSession(db, admin.id, {}, t0)
    let now = t0
    for (let i = 0; i < 9; i++) {
      now = new Date(now.getTime() + 25 * 86_400_000)
      await validateSessionToken(db, s.token, { fresh: true, now })
    }
    expect(await validateSessionToken(db, s.token, { fresh: true, now: new Date('2026-07-05T00:00:00Z') })).toBeNull()
  })

  it('meldet auf allen Geräten ab', async () => {
    const admin = await makeAdmin()
    const a = await createSession(db, admin.id)
    const b = await createSession(db, admin.id)
    expect((await listSessions(db, admin.id, a.sessionId)).filter((x) => x.current)).toHaveLength(1)
    expect(await revokeAllSessions(db, admin.id, a.sessionId)).toBe(1)
    expect(await validateSessionToken(db, a.token, { fresh: true })).not.toBeNull()
    expect(await validateSessionToken(db, b.token, { fresh: true })).toBeNull()
    expect(await revokeAllSessions(db, admin.id)).toBe(1)
    expect(await validateSessionToken(db, a.token, { fresh: true })).toBeNull()
  })

  it('weist unbrauchbare Tokens ohne Datenbankabfrage ab', async () => {
    expect(await validateSessionToken(db, null)).toBeNull()
    expect(await validateSessionToken(db, 'kurz')).toBeNull()
  })
})

describe('Die vier Konten', () => {
  it('lädt Kollegen per Einmal-Link ein; das Passwort setzen sie selbst', async () => {
    const admin = toSessionUser(await makeAdmin())
    const { user, inviteToken } = await inviteUser(db, admin, { username: 'Tom', displayName: 'Tom' })
    expect(user.status).toBe('invited')
    expect(await inviteInfo(db, inviteToken)).toEqual({ username: 'Tom', displayName: 'Tom', purpose: 'invite' })
    // Vor dem Annehmen ist keine Anmeldung möglich.
    expect(await status(login(db, { username: 'tom', password: PW }))).toBe(401)

    const accepted = await acceptInvite(db, { token: inviteToken, password: 'Mein-eigenes-Passwort-7' })
    expect(accepted.user.username).toBe('Tom')
    // Der Link funktioniert nur einmal.
    expect(await status(acceptInvite(db, { token: inviteToken, password: 'Noch-ein-Passwort-77' }))).toBe(410)
    expect(await status(login(db, { username: 'Tom', password: 'Mein-eigenes-Passwort-7' }))).toBe(200)
  })

  it('lässt höchstens vier Konten zu und keine doppelten Namen', async () => {
    const admin = toSessionUser(await makeAdmin())
    expect(await status(inviteUser(db, admin, { username: 'NOAH', displayName: 'Doppelt' }))).toBe(409)
    for (const name of ['Zwei', 'Drei', 'Vier']) await inviteUser(db, admin, { username: name, displayName: name })
    expect(await listUsers(db)).toHaveLength(MAX_USERS)
    expect(await status(inviteUser(db, admin, { username: 'Fuenf', displayName: 'Fünf' }))).toBe(409)
  })

  it('erlaubt die Verwaltung nur dem Administrator', async () => {
    const admin = toSessionUser(await makeAdmin())
    const { inviteToken } = await inviteUser(db, admin, { username: 'Tom', displayName: 'Tom' })
    const tom = (await acceptInvite(db, { token: inviteToken, password: 'Mein-eigenes-Passwort-7' })).user
    expect(tom.role).toBe('member')
    expect(await status(inviteUser(db, tom, { username: 'Eve', displayName: 'Eve' }))).toBe(403)
    expect(await status(createPasswordLink(db, tom, admin.id))).toBe(403)
    expect(await status(setUserDisabled(db, tom, admin.id, true))).toBe(403)
  })

  it('beendet beim Deaktivieren und beim Passwortwechsel die betroffenen Sitzungen', async () => {
    const admin = toSessionUser(await makeAdmin())
    const { inviteToken, user } = await inviteUser(db, admin, { username: 'Tom', displayName: 'Tom' })
    const tom = await acceptInvite(db, { token: inviteToken, password: 'Mein-eigenes-Passwort-7' })

    const other = await createSession(db, tom.user.id)
    await changePassword(db, tom.user, { current: 'Mein-eigenes-Passwort-7', next: 'Ein-ganz-neues-Passwort-3', keepSessionId: tom.sessionId })
    expect(await validateSessionToken(db, tom.token, { fresh: true })).not.toBeNull()
    expect(await validateSessionToken(db, other.token, { fresh: true })).toBeNull()
    expect(await status(changePassword(db, tom.user, { current: 'falsch', next: 'Noch-ein-neues-Passwort-4', keepSessionId: tom.sessionId }))).toBe(403)

    await setUserDisabled(db, admin, user.id, true)
    expect(await validateSessionToken(db, tom.token, { fresh: true })).toBeNull()
    expect(await status(login(db, { username: 'Tom', password: 'Ein-ganz-neues-Passwort-3' }))).toBe(401)
    expect(await status(setUserDisabled(db, admin, admin.id, true))).toBe(400)
  })

  it('setzt über einen Rücksetzlink ein neues Passwort und meldet überall ab', async () => {
    const admin = toSessionUser(await makeAdmin())
    const old = await login(db, { username: 'Noah', password: PW })
    const token = await createPasswordLink(db, admin, admin.id)
    expect((await inviteInfo(db, token))?.purpose).toBe('reset')
    await acceptInvite(db, { token, password: 'Zurueckgesetztes-Passwort-5' })
    expect(await validateSessionToken(db, old.token, { fresh: true })).toBeNull()
    expect(await status(login(db, { username: 'Noah', password: PW }))).toBe(401)
    expect(await status(login(db, { username: 'Noah', password: 'Zurueckgesetztes-Passwort-5' }))).toBe(200)
  })
})
