import 'server-only'
import path from 'node:path'
import { databaseUrlFromEnv } from '@db/connection.mjs'
import { DbNotConfiguredError, type Db } from './types'

export type { Db, Row } from './types'
export { DbNotConfiguredError } from './types'

interface DbState {
  promise: Promise<Db> | null
  info: { kind: 'postgres' | 'pglite' | 'none'; host?: string; tlsVerified?: boolean }
}

// Über Hot-Reloads und Fluid-Compute-Anfragen hinweg dieselbe Verbindung wiederverwenden.
const g = globalThis as unknown as { __vbpDb?: DbState }
const state: DbState = (g.__vbpDb ??= { promise: null, info: { kind: 'none' } })

async function create(): Promise<Db> {
  const url = databaseUrlFromEnv()
  const wantsPglite = process.env.VBP_DB === 'pglite'

  if (url && !wantsPglite) {
    const { createPostgresDb } = await import('./postgres')
    const handle = await createPostgresDb(url)
    state.info = { kind: 'postgres', host: handle.host, tlsVerified: handle.tlsVerified }
    return handle.db
  }

  // Eingebettete Datenbank: ausschließlich außerhalb der Produktion.
  if (wantsPglite && process.env.VERCEL_ENV !== 'production') {
    const { createPgliteDb } = await import('./pglite')
    const dataDir = process.env.VBP_PGLITE_DIR ?? path.join(process.cwd(), '.data', 'pglite')
    const db = await createPgliteDb({ dataDir: dataDir === 'memory' ? undefined : dataDir })
    state.info = { kind: 'pglite' }
    return db
  }

  throw new DbNotConfiguredError()
}

/** Liefert die (einmalig aufgebaute) Datenbankverbindung. */
export function getDb(): Promise<Db> {
  if (!state.promise) {
    state.promise = create().catch((err) => {
      state.promise = null // nächster Aufruf versucht es erneut
      throw err
    })
  }
  return state.promise
}

export function getDbInfo() {
  return state.info
}

export function isDbConfigured(): boolean {
  return Boolean(databaseUrlFromEnv()) || (process.env.VBP_DB === 'pglite' && process.env.VERCEL_ENV !== 'production')
}

/** Nur für Tests: eine vorbereitete Datenbank einsetzen. */
export function __setDbForTests(db: Db | null) {
  state.promise = db ? Promise.resolve(db) : null
  state.info = db ? { kind: db.kind } : { kind: 'none' }
}
