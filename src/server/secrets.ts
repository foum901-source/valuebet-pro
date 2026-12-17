import 'server-only'
import { createHmac, randomBytes } from 'node:crypto'
import type { Db } from './db/types'

/**
 * Vom Server selbst erzeugte Schlüssel. Sie entstehen beim ersten Gebrauch, liegen
 * ausschließlich in der Datenbank (Tabelle vbp.secrets) und werden nie ausgeliefert.
 * So braucht die App kein zusätzliches Geheimnis in den Umgebungsvariablen.
 */
const cache = new Map<string, string>()

export async function getServerSecret(db: Db, key: string, bytes = 32): Promise<string> {
  const cached = cache.get(key)
  if (cached) return cached
  const candidate = randomBytes(bytes).toString('base64url')
  await db.query(`insert into vbp.secrets (key, value) values ($1, $2) on conflict (key) do nothing`, [key, candidate])
  const row = await db.one<{ value: string }>(`select value from vbp.secrets where key = $1`, [key])
  if (!row) throw new Error('Server-Schlüssel konnte nicht angelegt werden.')
  cache.set(key, row.value)
  return row.value
}

/** Pseudonymisiert einen Wert (z. B. eine IP-Adresse), damit er nicht im Klartext gespeichert wird. */
export async function pseudonymize(db: Db, value: string): Promise<string> {
  const secret = await getServerSecret(db, 'hmac')
  return createHmac('sha256', secret).update(value).digest('base64url').slice(0, 32)
}

export function __clearSecretCacheForTests() {
  cache.clear()
}
