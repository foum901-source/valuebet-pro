import type { Db, Row } from './types'
import { runMigrations } from '@db/migrate.mjs'
import { pgTimestampToIso } from './parse'

// OIDs, deren Rückgabewerte wir vereinheitlichen (identisch zu `postgres.ts`).
const INT8 = 20
const NUMERIC = 1700
const TIMESTAMP = 1114
const TIMESTAMPTZ = 1184
const DATE = 1082

const parsers = {
  [INT8]: (v: string) => Number(v),
  [NUMERIC]: (v: string) => Number(v),
  [TIMESTAMP]: pgTimestampToIso,
  [TIMESTAMPTZ]: pgTimestampToIso,
  [DATE]: (v: string) => v,
}

type Queryable = {
  query: (text: string, params?: unknown[], options?: unknown) => Promise<{ rows: unknown[] }>
  exec: (text: string) => Promise<unknown>
}

function wrap(q: Queryable, transaction?: (fn: (tx: Queryable) => Promise<unknown>) => Promise<unknown>): Db {
  const db: Db = {
    kind: 'pglite',
    async query<T = Row>(text: string, params: unknown[] = []) {
      const res = await q.query(text, params, { parsers })
      return res.rows as T[]
    },
    async one<T = Row>(text: string, params: unknown[] = []) {
      const rows = await db.query<T>(text, params)
      return rows[0] ?? null
    },
    async tx<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
      if (!transaction) return fn(db) // bereits in einer Transaktion
      return (await transaction(async (t) => fn(wrap(t)))) as T
    },
  }
  return db
}

/**
 * Eingebettete PostgreSQL-Datenbank (WASM). Nur für Tests und lokale Entwicklung.
 * Ohne `dataDir` liegt sie vollständig im Arbeitsspeicher.
 */
export async function createPgliteDb(options: { dataDir?: string; migrate?: boolean } = {}): Promise<Db & { close: () => Promise<void> }> {
  const { PGlite } = await import('@electric-sql/pglite')
  const pg = options.dataDir ? new PGlite(options.dataDir) : new PGlite()
  await pg.waitReady
  if (options.migrate !== false) {
    await runMigrations({
      query: (text, params) => pg.query(text, params as unknown[]) as Promise<{ rows: unknown[] }>,
      exec: (text) => pg.exec(text),
    })
  }
  const db = wrap(pg as unknown as Queryable, (fn) => pg.transaction((t) => fn(t as unknown as Queryable)))
  return Object.assign(db, { close: () => pg.close() })
}
