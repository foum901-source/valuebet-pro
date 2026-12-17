import 'server-only'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Db } from '../db/types'
import type { SessionUser, UserRole } from '@/lib/domain'
import { HttpError, badRequest, conflict, forbidden, notFound, tooManyRequests } from '../http/errors'
import { hashPassword, passwordProblem, verifyPassword } from './password'
import { MAX_FAILURES_PER_IP, MAX_FAILURES_PER_USER, lockState, recordAttempt } from './attempts'
import { createSession, revokeAllSessions } from './session'

/** Die App ist für genau vier Personen gedacht. */
export const MAX_USERS = 4
export const INVITE_TTL_HOURS = 72
const AVATAR_COLORS = ['#00E6A0', '#4285FF', '#FFB547', '#C084FC']

const USERNAME_RE = /^[\p{L}\p{N}._-]{3,32}$/u
const hashToken = (t: string) => createHash('sha256').update(t).digest('hex')

export interface UserRow {
  id: string
  username: string
  display_name: string
  role: UserRole
  avatar_color: string
  avatar_image: string | null
  password_hash: string | null
  disabled_at: string | null
  created_at: string
}

export const toSessionUser = (r: UserRow): SessionUser => ({
  id: r.id,
  username: r.username,
  displayName: r.display_name,
  role: r.role,
  avatarColor: r.avatar_color,
  avatarImage: r.avatar_image,
})

function checkUsername(username: string): string {
  const u = username.trim()
  if (!USERNAME_RE.test(u)) {
    throw badRequest('Der Benutzername braucht 3 bis 32 Zeichen: Buchstaben, Ziffern, Punkt, Binde- oder Unterstrich.')
  }
  return u
}

function checkDisplayName(name: string): string {
  const n = name.trim().replace(/\s+/g, ' ')
  if (n.length < 1 || n.length > 60) throw badRequest('Der Anzeigename braucht 1 bis 60 Zeichen.')
  return n
}

export async function audit(
  db: Db,
  actorId: string | null,
  action: string,
  entity?: string,
  entityId?: string,
  detail: Record<string, unknown> = {},
): Promise<void> {
  await db
    .query(`insert into vbp.audit_log (actor_id, action, entity, entity_id, detail) values ($1, $2, $3, $4, $5::jsonb)`, [
      actorId,
      action,
      entity ?? null,
      entityId ?? null,
      JSON.stringify(detail),
    ])
    .catch((err) => console.error('[audit] Eintrag fehlgeschlagen:', (err as Error).message))
}

export async function countUsers(db: Db): Promise<number> {
  const row = await db.one<{ n: number }>(`select count(*)::int as n from vbp.users`)
  return row?.n ?? 0
}

// ───────────────────────────── Ersteinrichtung ─────────────────────────────

export interface SetupStatus {
  /** true, solange noch kein Konto existiert. */
  needed: boolean
  /** true, wenn SETUP_TOKEN in den Umgebungsvariablen hinterlegt und lang genug ist. */
  tokenConfigured: boolean
}

export async function setupStatus(db: Db): Promise<SetupStatus> {
  const token = process.env.SETUP_TOKEN ?? ''
  return { needed: (await countUsers(db)) === 0, tokenConfigured: token.length >= 16 }
}

/**
 * Legt das erste Admin-Konto an. Nur möglich, solange kein Konto existiert,
 * und nur mit dem Einmal-Code aus der Umgebungsvariablen SETUP_TOKEN.
 */
export async function createFirstAdmin(
  db: Db,
  input: { setupToken: string; username: string; displayName: string; password: string },
  now: Date = new Date(),
): Promise<UserRow> {
  const expected = process.env.SETUP_TOKEN ?? ''
  if (expected.length < 16) {
    throw new HttpError(503, 'setup_not_configured', 'Die Ersteinrichtung ist nicht freigeschaltet: In Vercel fehlt die Variable SETUP_TOKEN (mindestens 16 Zeichen).')
  }
  const lock = await lockState(db, 'setup', MAX_FAILURES_PER_USER, now)
  if (lock.locked) throw tooManyRequests('Zu viele Fehlversuche. Bitte später erneut versuchen.', lock.retryAfterSeconds)

  const a = createHash('sha256').update(input.setupToken).digest()
  const b = createHash('sha256').update(expected).digest()
  if (!timingSafeEqual(a, b)) {
    await recordAttempt(db, 'setup', false, now)
    throw forbidden('Der Einrichtungs-Code stimmt nicht.')
  }

  const username = checkUsername(input.username)
  const displayName = checkDisplayName(input.displayName)
  const problem = passwordProblem(input.password, username)
  if (problem) throw badRequest(problem)
  const passwordHash = await hashPassword(input.password)

  return db.tx(async (tx) => {
    // Sperre, damit zwei gleichzeitige Einrichtungen nicht beide gewinnen.
    await tx.query(`select pg_advisory_xact_lock(727274002)`)
    if ((await countUsers(tx)) > 0) throw conflict('Die App ist bereits eingerichtet. Bitte melde dich an.')
    const row = await tx.one<UserRow>(
      `insert into vbp.users (username, username_lower, display_name, role, password_hash, avatar_color)
       values ($1, $2, $3, 'admin', $4, $5) returning *`,
      [username, username.toLowerCase(), displayName, passwordHash, AVATAR_COLORS[0]],
    )
    await tx.query(`insert into vbp.user_settings (user_id) values ($1)`, [row!.id])
    await audit(tx, row!.id, 'setup.first_admin', 'user', row!.id)
    return row!
  })
}

// ───────────────────────────── Anmeldung ─────────────────────────────

export interface LoginResult {
  user: SessionUser
  token: string
  sessionId: string
  expiresAt: Date
}

export async function login(
  db: Db,
  input: { username: string; password: string; ipHash?: string | null; userAgent?: string | null },
  now: Date = new Date(),
): Promise<LoginResult> {
  const usernameLower = input.username.trim().toLowerCase()
  const userKey = `u:${usernameLower.slice(0, 64)}`
  const ipKey = input.ipHash ? `ip:${input.ipHash}` : null

  const userLock = await lockState(db, userKey, MAX_FAILURES_PER_USER, now)
  if (userLock.locked) {
    throw tooManyRequests(
      `Zu viele Fehlversuche. Die Anmeldung ist für ${Math.ceil(userLock.retryAfterSeconds / 60)} Minuten gesperrt.`,
      userLock.retryAfterSeconds,
    )
  }
  if (ipKey) {
    const ipLock = await lockState(db, ipKey, MAX_FAILURES_PER_IP, now)
    if (ipLock.locked) throw tooManyRequests('Zu viele Fehlversuche von diesem Anschluss. Bitte später erneut versuchen.', ipLock.retryAfterSeconds)
  }

  const row = await db.one<UserRow>(`select * from vbp.users where username_lower = $1`, [usernameLower])
  const usable = row && !row.disabled_at && row.password_hash ? row : null
  const ok = await verifyPassword(input.password, usable?.password_hash)

  if (!usable || !ok) {
    await recordAttempt(db, userKey, false, now)
    if (ipKey) await recordAttempt(db, ipKey, false, now)
    // Bewusst dieselbe Meldung für „Konto unbekannt“ und „Passwort falsch“.
    throw new HttpError(401, 'invalid_credentials', 'Benutzername oder Passwort stimmt nicht.')
  }

  await recordAttempt(db, userKey, true, now)
  if (ipKey) await recordAttempt(db, ipKey, true, now)
  const session = await createSession(db, usable.id, { userAgent: input.userAgent, ipHash: input.ipHash }, now)
  await audit(db, usable.id, 'auth.login', 'session', session.sessionId)
  return { user: toSessionUser(usable), ...session }
}

// ───────────────────────────── Verwaltung der vier Konten ─────────────────────────────

export interface ManagedUser {
  id: string
  username: string
  displayName: string
  role: UserRole
  avatarColor: string
  status: 'active' | 'invited' | 'disabled'
  createdAt: string
  activeSessions: number
}

export async function listUsers(db: Db): Promise<ManagedUser[]> {
  const rows = await db.query<UserRow & { active_sessions: number }>(
    `select u.*, (select count(*)::int from vbp.sessions s
                   where s.user_id = u.id and s.revoked_at is null and s.expires_at > now()) as active_sessions
       from vbp.users u order by u.created_at`,
  )
  return rows.map((r) => ({
    id: r.id,
    username: r.username,
    displayName: r.display_name,
    role: r.role,
    avatarColor: r.avatar_color,
    status: r.disabled_at ? 'disabled' : r.password_hash ? 'active' : 'invited',
    createdAt: r.created_at,
    activeSessions: r.active_sessions,
  }))
}

async function issueInvite(db: Db, userId: string, createdBy: string, purpose: 'invite' | 'reset', now: Date): Promise<string> {
  const token = randomBytes(32).toString('base64url')
  await db.query(`update vbp.invites set used_at = now() where user_id = $1 and used_at is null`, [userId])
  await db.query(
    `insert into vbp.invites (user_id, token_hash, purpose, created_by, expires_at) values ($1, $2, $3, $4, $5)`,
    [userId, hashToken(token), purpose, createdBy, new Date(now.getTime() + INVITE_TTL_HOURS * 3_600_000).toISOString()],
  )
  return token
}

/**
 * Legt ein Konto ohne Passwort an und liefert ein Einmal-Token für den Einladungslink.
 * Das Passwort setzt die eingeladene Person selbst.
 */
export async function inviteUser(
  db: Db,
  admin: SessionUser,
  input: { username: string; displayName: string; role?: UserRole },
  now: Date = new Date(),
): Promise<{ user: ManagedUser; inviteToken: string }> {
  if (admin.role !== 'admin') throw forbidden()
  const username = checkUsername(input.username)
  const displayName = checkDisplayName(input.displayName)

  return db.tx(async (tx) => {
    await tx.query(`select pg_advisory_xact_lock(727274002)`)
    const n = await countUsers(tx)
    if (n >= MAX_USERS) throw conflict(`Es sind bereits ${MAX_USERS} Konten angelegt. Mehr sind nicht vorgesehen.`)
    const exists = await tx.one(`select 1 from vbp.users where username_lower = $1`, [username.toLowerCase()])
    if (exists) throw conflict('Diesen Benutzernamen gibt es schon.')
    const row = await tx.one<UserRow>(
      `insert into vbp.users (username, username_lower, display_name, role, avatar_color)
       values ($1, $2, $3, $4, $5) returning *`,
      [username, username.toLowerCase(), displayName, input.role === 'admin' ? 'admin' : 'member', AVATAR_COLORS[n % AVATAR_COLORS.length]],
    )
    await tx.query(`insert into vbp.user_settings (user_id) values ($1)`, [row!.id])
    const inviteToken = await issueInvite(tx, row!.id, admin.id, 'invite', now)
    await audit(tx, admin.id, 'user.invite', 'user', row!.id)
    return {
      inviteToken,
      user: {
        id: row!.id,
        username: row!.username,
        displayName: row!.display_name,
        role: row!.role,
        avatarColor: row!.avatar_color,
        status: 'invited' as const,
        createdAt: row!.created_at,
        activeSessions: 0,
      },
    }
  })
}

/** Erzeugt einen neuen Einmal-Link, mit dem die Person ihr Passwort (neu) setzt. */
export async function createPasswordLink(db: Db, admin: SessionUser, userId: string, now: Date = new Date()): Promise<string> {
  if (admin.role !== 'admin') throw forbidden()
  const row = await db.one<UserRow>(`select * from vbp.users where id = $1`, [userId])
  if (!row) throw notFound('Konto nicht gefunden.')
  const token = await issueInvite(db, userId, admin.id, row.password_hash ? 'reset' : 'invite', now)
  await audit(db, admin.id, 'user.password_link', 'user', userId)
  return token
}

export async function inviteInfo(db: Db, token: string, now: Date = new Date()): Promise<{ username: string; displayName: string; purpose: 'invite' | 'reset' } | null> {
  const row = await db.one<{ username: string; display_name: string; purpose: 'invite' | 'reset' }>(
    `select u.username, u.display_name, i.purpose from vbp.invites i join vbp.users u on u.id = i.user_id
      where i.token_hash = $1 and i.used_at is null and i.expires_at > $2 and u.disabled_at is null`,
    [hashToken(token), now.toISOString()],
  )
  return row ? { username: row.username, displayName: row.display_name, purpose: row.purpose } : null
}

/** Setzt über einen Einladungs- oder Rücksetzlink das Passwort und meldet die Person an. */
export async function acceptInvite(
  db: Db,
  input: { token: string; password: string; ipHash?: string | null; userAgent?: string | null },
  now: Date = new Date(),
): Promise<LoginResult> {
  const invalid = new HttpError(410, 'invite_invalid', 'Dieser Link ist ungültig oder abgelaufen. Bitte um einen neuen Link bitten.')
  const user = await db.tx(async (tx) => {
    const inv = await tx.one<{ id: string; user_id: string }>(
      `select i.id, i.user_id from vbp.invites i join vbp.users u on u.id = i.user_id
        where i.token_hash = $1 and i.used_at is null and i.expires_at > $2 and u.disabled_at is null
        for update of i`,
      [hashToken(input.token), now.toISOString()],
    )
    if (!inv) throw invalid
    const row = await tx.one<UserRow>(`select * from vbp.users where id = $1`, [inv.user_id])
    if (!row) throw invalid
    const problem = passwordProblem(input.password, row.username)
    if (problem) throw badRequest(problem)
    const hash = await hashPassword(input.password)
    await tx.query(`update vbp.users set password_hash = $2, updated_at = now(), version = version + 1 where id = $1`, [row.id, hash])
    await tx.query(`update vbp.invites set used_at = now() where id = $1`, [inv.id])
    await audit(tx, row.id, 'user.password_set', 'user', row.id)
    return row
  })
  // Ein neues Passwort beendet alle bisherigen Sitzungen.
  await revokeAllSessions(db, user.id)
  const session = await createSession(db, user.id, { userAgent: input.userAgent, ipHash: input.ipHash }, now)
  return { user: toSessionUser(user), ...session }
}

export async function changePassword(
  db: Db,
  user: SessionUser,
  input: { current: string; next: string; keepSessionId: string },
): Promise<void> {
  const row = await db.one<UserRow>(`select * from vbp.users where id = $1`, [user.id])
  if (!row || !(await verifyPassword(input.current, row.password_hash))) {
    throw new HttpError(403, 'invalid_credentials', 'Das aktuelle Passwort stimmt nicht.')
  }
  const problem = passwordProblem(input.next, row.username)
  if (problem) throw badRequest(problem)
  if (input.next === input.current) throw badRequest('Das neue Passwort muss sich vom bisherigen unterscheiden.')
  await db.query(`update vbp.users set password_hash = $2, updated_at = now(), version = version + 1 where id = $1`, [
    user.id,
    await hashPassword(input.next),
  ])
  await revokeAllSessions(db, user.id, input.keepSessionId)
  await audit(db, user.id, 'user.password_change', 'user', user.id)
}

export async function updateProfile(
  db: Db,
  user: SessionUser,
  input: { displayName?: string; avatarColor?: string; avatarImage?: string | null },
): Promise<SessionUser> {
  const sets: string[] = []
  const params: unknown[] = [user.id]
  if (input.displayName !== undefined) {
    params.push(checkDisplayName(input.displayName))
    sets.push(`display_name = $${params.length}`)
  }
  if (input.avatarColor !== undefined) {
    if (!/^#[0-9a-fA-F]{6}$/.test(input.avatarColor)) throw badRequest('Ungültige Farbe.')
    params.push(input.avatarColor)
    sets.push(`avatar_color = $${params.length}`)
  }
  if (input.avatarImage !== undefined) {
    if (input.avatarImage !== null) {
      if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(input.avatarImage)) throw badRequest('Das Profilbild muss ein PNG-, JPEG- oder WebP-Bild sein.')
      if (input.avatarImage.length > 90_000) throw badRequest('Das Profilbild ist zu groß (höchstens etwa 60 kB).')
    }
    params.push(input.avatarImage)
    sets.push(`avatar_image = $${params.length}`)
  }
  if (sets.length === 0) return user
  const row = await db.one<UserRow>(
    `update vbp.users set ${sets.join(', ')}, updated_at = now(), version = version + 1 where id = $1 returning *`,
    params,
  )
  if (!row) throw notFound('Konto nicht gefunden.')
  return toSessionUser(row)
}

export async function setUserDisabled(db: Db, admin: SessionUser, userId: string, disabled: boolean): Promise<void> {
  if (admin.role !== 'admin') throw forbidden()
  if (userId === admin.id) throw badRequest('Das eigene Konto lässt sich nicht deaktivieren.')
  const rows = await db.query(
    `update vbp.users set disabled_at = ${disabled ? 'now()' : 'null'}, updated_at = now() where id = $1 returning id`,
    [userId],
  )
  if (rows.length === 0) throw notFound('Konto nicht gefunden.')
  if (disabled) await revokeAllSessions(db, userId)
  await audit(db, admin.id, disabled ? 'user.disable' : 'user.enable', 'user', userId)
}
