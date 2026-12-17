import 'server-only'
import type { Db } from '../db/types'

/** Begrenzung fehlgeschlagener Anmeldungen (dauerhaft in der Datenbank, gilt über alle Instanzen). */
export const LOGIN_WINDOW_MINUTES = 15
export const MAX_FAILURES_PER_USER = 5
export const MAX_FAILURES_PER_IP = 30

export interface LockState {
  locked: boolean
  retryAfterSeconds: number
  failures: number
}

/**
 * Zählt Fehlversuche im Zeitfenster seit der letzten erfolgreichen Anmeldung.
 * Gesperrt wird, bis der älteste gezählte Fehlversuch aus dem Fenster fällt.
 */
export async function lockState(db: Db, key: string, maxFailures: number, now: Date = new Date()): Promise<LockState> {
  const since = new Date(now.getTime() - LOGIN_WINDOW_MINUTES * 60_000).toISOString()
  const row = await db.one<{ failures: number; oldest: string | null }>(
    `select count(*)::int as failures, min(at) as oldest
       from vbp.login_attempts a
      where a.key = $1 and a.success = false and a.at > $2
        and a.at > coalesce((select max(s.at) from vbp.login_attempts s where s.key = $1 and s.success = true), '-infinity'::timestamptz)`,
    [key, since],
  )
  const failures = row?.failures ?? 0
  if (failures < maxFailures || !row?.oldest) return { locked: false, retryAfterSeconds: 0, failures }
  const unlockAt = new Date(row.oldest).getTime() + LOGIN_WINDOW_MINUTES * 60_000
  const retryAfterSeconds = Math.max(1, Math.ceil((unlockAt - now.getTime()) / 1000))
  return { locked: true, retryAfterSeconds, failures }
}

export async function recordAttempt(db: Db, key: string, success: boolean, now: Date = new Date()): Promise<void> {
  await db.query(`insert into vbp.login_attempts (key, success, at) values ($1, $2, $3)`, [key, success, now.toISOString()])
  // Gelegentlich aufräumen, damit die Tabelle klein bleibt.
  if (Math.random() < 0.05) {
    await db.query(`delete from vbp.login_attempts where at < now() - interval '14 days'`).catch(() => {})
  }
}
