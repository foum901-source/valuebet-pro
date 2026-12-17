// Vorwärts-Migrationen für ValueBet Pro.
// Bewusst als schlichtes ESM-JavaScript gehalten: Der Runner läuft im Vercel-Build
// (node db/migrate-cli.mjs), in Tests gegen die eingebettete Datenbank und lokal.
import { readdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

export const MIGRATIONS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations')

// Beliebige, aber feste Zahl für die Transaktionssperre (verhindert parallele Läufe).
const LOCK_KEY = 727274001

/**
 * @typedef {{ query: (text: string, params?: unknown[]) => Promise<{ rows: any[] }>, exec: (text: string) => Promise<unknown> }} MigrationClient
 * `exec` muss mehrere Anweisungen in einem Aufruf ausführen können, und alle Aufrufe
 * müssen über dieselbe Verbindung laufen (eine Migration = eine Transaktion).
 */

/** @returns {Promise<{ name: string, sql: string, checksum: string }[]>} */
export async function listMigrations(dir = MIGRATIONS_DIR) {
  const files = (await readdir(/* turbopackIgnore: true */ dir)).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort()
  const out = []
  for (const name of files) {
    const sql = await readFile(/* turbopackIgnore: true */ path.join(dir, name), 'utf8')
    out.push({ name, sql, checksum: createHash('sha256').update(sql).digest('hex') })
  }
  return out
}

/**
 * Führt alle noch nicht angewendeten Migrationen aus.
 * @param {MigrationClient} client
 * @param {{ dir?: string, log?: (msg: string) => void }} [options]
 * @returns {Promise<{ applied: string[], skipped: string[] }>}
 */
export async function runMigrations(client, options = {}) {
  const log = options.log ?? (() => {})
  const migrations = await listMigrations(options.dir)

  await client.exec('create schema if not exists vbp')
  await client.exec(
    `create table if not exists vbp.schema_migrations (
       name text primary key,
       checksum text not null,
       applied_at timestamptz not null default now()
     )`,
  )

  const applied = []
  const skipped = []
  for (const m of migrations) {
    await client.exec('begin')
    try {
      await client.query('select pg_advisory_xact_lock($1)', [LOCK_KEY])
      const { rows } = await client.query('select checksum from vbp.schema_migrations where name = $1', [m.name])
      if (rows.length > 0) {
        if (rows[0].checksum !== m.checksum) {
          throw new Error(
            `Migration ${m.name} wurde nach dem Anwenden verändert (Prüfsumme weicht ab). ` +
              'Angewendete Migrationen sind unveränderlich – bitte eine neue Migration anlegen.',
          )
        }
        await client.exec('commit')
        skipped.push(m.name)
        continue
      }
      await client.exec(m.sql)
      await client.query('insert into vbp.schema_migrations (name, checksum) values ($1, $2)', [m.name, m.checksum])
      await client.exec('commit')
      applied.push(m.name)
      log(`Migration angewendet: ${m.name}`)
    } catch (err) {
      await client.exec('rollback').catch(() => {})
      throw err
    }
  }
  return { applied, skipped }
}

export { resolveConnection, databaseUrlFromEnv } from './connection.mjs'
