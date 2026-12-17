import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import type { Db } from '../db/types'
import type { SessionUser, UserRole } from '@/lib/domain'

/** Sitzungen: zufälliges Token im HttpOnly-Cookie, in der Datenbank liegt nur dessen SHA-256. */

export const SESSION_TTL_DAYS = 30 // gleitend: verlängert sich bei Nutzung
export const SESSION_MAX_AGE_DAYS = 180 // absolute Obergrenze ab Anmeldung
const TOUCH_INTERVAL_MS = 10 * 60_000 // last_seen höchstens alle 10 Minuten schreiben
const CACHE_TTL_MS = 30_000 // Widerruf greift auf anderen Instanzen nach spätestens 30 s

export const COOKIE_SECURE = '__Host-vbp_session'
export const COOKIE_DEV = 'vbp_session'
export const cookieName = (secure: boolean) => (secure ? COOKIE_SECURE : COOKIE_DEV)

export interface ActiveSession {
  sessionId: string
  user: SessionUser
  expiresAt: string
}

const DAY = 86_400_000
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

const cache = new Map<string, { value: ActiveSession; checkedAt: number }>()

export async function createSession(
  db: Db,
  userId: string,
  meta: { userAgent?: string | null; ipHash?: string | null } = {},
  now: Date = new Date(),
): Promise<{ token: string; sessionId: string; expiresAt: Date }> {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(now.getTime() + SESSION_TTL_DAYS * DAY)
  const row = await db.one<{ id: string }>(
    `insert into vbp.sessions (user_id, token_hash, created_at, last_seen_at, expires_at, user_agent, ip_hash)
     values ($1, $2, $3, $3, $4, $5, $6) returning id`,
    [userId, hashToken(token), now.toISOString(), expiresAt.toISOString(), meta.userAgent?.slice(0, 300) ?? null, meta.ipHash ?? null],
  )
  return { token, sessionId: row!.id, expiresAt }
}

interface SessionRow {
  session_id: string
  created_at: string
  last_seen_at: string
  expires_at: string
  user_id: string
  username: string
  display_name: string
  role: UserRole
  avatar_color: string
  avatar_image: string | null
}

/**
 * Prüft ein Sitzungs-Token. `fresh: true` umgeht den kurzen Zwischenspeicher
 * (für Verwaltungs- und Schreibzugriffe, damit ein Widerruf sofort wirkt).
 */
export async function validateSessionToken(
  db: Db,
  token: string | null | undefined,
  options: { fresh?: boolean; now?: Date } = {},
): Promise<ActiveSession | null> {
  if (!token || token.length < 20 || token.length > 200) return null
  const now = options.now ?? new Date()
  const tokenHash = hashToken(token)

  if (!options.fresh) {
    const hit = cache.get(tokenHash)
    if (hit && now.getTime() - hit.checkedAt < CACHE_TTL_MS && new Date(hit.value.expiresAt) > now) return hit.value
  }

  const row = await db.one<SessionRow>(
    `select s.id as session_id, s.created_at, s.last_seen_at, s.expires_at,
            u.id as user_id, u.username, u.display_name, u.role, u.avatar_color, u.avatar_image
       from vbp.sessions s join vbp.users u on u.id = s.user_id
      where s.token_hash = $1 and s.revoked_at is null and s.expires_at > $2 and u.disabled_at is null`,
    [tokenHash, now.toISOString()],
  )
  if (!row) {
    cache.delete(tokenHash)
    return null
  }

  let expiresAt = row.expires_at
  if (now.getTime() - new Date(row.last_seen_at).getTime() > TOUCH_INTERVAL_MS) {
    const hardLimit = new Date(row.created_at).getTime() + SESSION_MAX_AGE_DAYS * DAY
    expiresAt = new Date(Math.min(hardLimit, now.getTime() + SESSION_TTL_DAYS * DAY)).toISOString()
    await db.query(`update vbp.sessions set last_seen_at = $2, expires_at = $3 where id = $1`, [
      row.session_id,
      now.toISOString(),
      expiresAt,
    ])
  }

  const value: ActiveSession = {
    sessionId: row.session_id,
    expiresAt,
    user: {
      id: row.user_id,
      username: row.username,
      displayName: row.display_name,
      role: row.role,
      avatarColor: row.avatar_color,
      avatarImage: row.avatar_image,
    },
  }
  cache.set(tokenHash, { value, checkedAt: now.getTime() })
  if (cache.size > 500) cache.clear()
  return value
}

export async function revokeSession(db: Db, sessionId: string, userId?: string): Promise<boolean> {
  const rows = await db.query(
    `update vbp.sessions set revoked_at = now()
      where id = $1 and revoked_at is null and ($2::uuid is null or user_id = $2::uuid) returning id`,
    [sessionId, userId ?? null],
  )
  cache.clear()
  return rows.length > 0
}

/** Meldet einen Nutzer auf allen Geräten ab. `exceptSessionId` bleibt bestehen. */
export async function revokeAllSessions(db: Db, userId: string, exceptSessionId?: string): Promise<number> {
  const rows = await db.query(
    `update vbp.sessions set revoked_at = now()
      where user_id = $1 and revoked_at is null and ($2::uuid is null or id <> $2::uuid) returning id`,
    [userId, exceptSessionId ?? null],
  )
  cache.clear()
  return rows.length
}

export interface SessionInfo {
  id: string
  createdAt: string
  lastSeenAt: string
  expiresAt: string
  userAgent: string | null
  current: boolean
}

export async function listSessions(db: Db, userId: string, currentSessionId?: string): Promise<SessionInfo[]> {
  const rows = await db.query<{ id: string; created_at: string; last_seen_at: string; expires_at: string; user_agent: string | null }>(
    `select id, created_at, last_seen_at, expires_at, user_agent from vbp.sessions
      where user_id = $1 and revoked_at is null and expires_at > now() order by last_seen_at desc`,
    [userId],
  )
  return rows.map((r) => ({
    id: r.id,
    createdAt: r.created_at,
    lastSeenAt: r.last_seen_at,
    expiresAt: r.expires_at,
    userAgent: r.user_agent,
    current: r.id === currentSessionId,
  }))
}

/** Attribute des Sitzungs-Cookies. `__Host-` erzwingt Secure, Path=/ und verbietet Domain. */
export function sessionCookie(token: string, expiresAt: Date, secure: boolean) {
  return {
    name: cookieName(secure),
    value: token,
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/',
    expires: expiresAt,
  }
}

export function clearedSessionCookie(secure: boolean) {
  return { name: cookieName(secure), value: '', httpOnly: true, secure, sameSite: 'lax' as const, path: '/', maxAge: 0 }
}

export function __clearSessionCacheForTests() {
  cache.clear()
}
