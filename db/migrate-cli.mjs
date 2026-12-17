#!/usr/bin/env node
// Aufruf:  node db/migrate-cli.mjs [--if-configured]
// Wendet offene Migrationen auf die Datenbank aus DATABASE_URL (oder POSTGRES_URL) an.
// Mit --if-configured endet der Lauf ohne Fehler, wenn keine Datenbank hinterlegt ist
// (so bricht der erste Vercel-Build vor der Datenbank-Einrichtung nicht ab).
import pg from 'pg'
import { runMigrations, resolveConnection, databaseUrlFromEnv } from './migrate.mjs'

const ifConfigured = process.argv.includes('--if-configured')
const rawUrl = databaseUrlFromEnv()

if (!rawUrl) {
  const msg = 'Keine Datenbank konfiguriert (DATABASE_URL fehlt) – Migrationen übersprungen.'
  if (ifConfigured) {
    console.warn(`[migrate] ${msg}`)
    process.exit(0)
  }
  console.error(`[migrate] ${msg}`)
  process.exit(1)
}

const { connectionString, ssl, tlsVerified, host } = resolveConnection(rawUrl)
if (!tlsVerified && ssl !== false) {
  console.warn(`[migrate] Hinweis: TLS-Zertifikat von ${host} wird nicht geprüft (DATABASE_CA_CERT nicht gesetzt).`)
}

const client = new pg.Client({ connectionString, ssl, connectionTimeoutMillis: 15_000, statement_timeout: 120_000 })

try {
  await client.connect()
  const result = await runMigrations(
    { query: (text, params) => client.query(text, params), exec: (text) => client.query(text) },
    { log: (m) => console.log(`[migrate] ${m}`) },
  )
  console.log(`[migrate] Fertig: ${result.applied.length} angewendet, ${result.skipped.length} bereits vorhanden.`)
} catch (err) {
  // Keine Verbindungsdaten in die Ausgabe schreiben.
  console.error(`[migrate] Fehlgeschlagen: ${err instanceof Error ? err.message : String(err)}`)
  process.exitCode = 1
} finally {
  await client.end().catch(() => {})
}
