import 'server-only'
import pg from 'pg'
import { resolveConnection } from '@db/connection.mjs'
import type { Db, Row } from './types'
import { pgTimestampToIso } from './parse'

// Einheitliche Rückgabetypen (identisch zu `pglite.ts`):
// bigint/numeric → number, Zeitstempel → ISO-String, date → 'YYYY-MM-DD'.
pg.types.setTypeParser(20, (v) => Number(v))
pg.types.setTypeParser(1700, (v) => Number(v))
pg.types.setTypeParser(1114, pgTimestampToIso)
pg.types.setTypeParser(1184, pgTimestampToIso)
pg.types.setTypeParser(1082, (v) => v)

type Queryable = { query: (text: string, params?: unknown[]) => Promise<{ rows: unknown[] }> }

function wrap(q: Queryable, pool?: pg.Pool): Db {
  const db: Db = {
    kind: 'postgres',
    async query<T = Row>(text: string, params: unknown[] = []) {
      const res = await q.query(text, params)
      return res.rows as T[]
    },
    async one<T = Row>(text: string, params: unknown[] = []) {
      const rows = await db.query<T>(text, params)
      return rows[0] ?? null
    },
    async tx<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      if (!pool) return fn(db) // bereits in einer Transaktion
      const client = await pool.connect()
      try {
        await client.query('begin')
        const result = await fn(wrap(client as unknown as Queryable))
        await client.query('commit')
        return result
      } catch (err) {
        await client.query('rollback').catch(() => {})
        throw err
      } finally {
        client.release()
      }
    },
  }
  return db
}

export interface PostgresHandle {
  db: Db
  tlsVerified: boolean
  host: string
}

export async function createPostgresDb(rawUrl: string): Promise<PostgresHandle> {
  const { connectionString, ssl, tlsVerified, host } = resolveConnection(rawUrl)
  const pool = new pg.Pool({
    connectionString,
    ssl,
    // Wenige Verbindungen genügen für vier Nutzer; der Supabase-Pooler bündelt zusätzlich.
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
    statement_timeout: 15_000,
  })
  pool.on('error', (err) => {
    console.error('[db] Verbindungsfehler im Pool:', err.message)
  })
  try {
    // Schließt Leerlauf-Verbindungen, bevor eine Vercel-Instanz pausiert wird.
    const { attachDatabasePool } = await import('@vercel/functions')
    attachDatabasePool(pool)
  } catch {
    // Außerhalb von Vercel nicht verfügbar – unkritisch.
  }
  return { db: wrap(pool as unknown as Queryable, pool), tlsVerified, host }
}
