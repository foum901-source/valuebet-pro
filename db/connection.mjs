// Verbindungsdaten für PostgreSQL – ohne Dateizugriffe, damit der Server-Code schlank bleibt.

/**
 * Baut die TLS-Optionen für eine PostgreSQL-Verbindung.
 * - Eigene CA (DATABASE_CA_CERT, PEM) → volle Prüfung.
 * - Supabase ohne hinterlegte CA → verschlüsselt, aber ohne Zertifikatsprüfung
 *   (Supabase signiert mit einer eigenen CA). Der Systemstatus weist darauf hin.
 * - Alle anderen Hosts → volle Prüfung gegen die System-CAs.
 * @param {string} connectionString
 * @param {NodeJS.ProcessEnv} [env]
 */
export function resolveConnection(connectionString, env = process.env) {
  const url = new URL(connectionString)
  const host = url.hostname
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1'
  const sslmode = url.searchParams.get('sslmode')
  // pg wertet sslmode selbst aus; wir setzen TLS explizit und entfernen den Parameter.
  url.searchParams.delete('sslmode')

  /** @type {false | { ca?: string, rejectUnauthorized: boolean }} */
  let ssl
  let tlsVerified = true
  if (isLocal || sslmode === 'disable') {
    ssl = false
    tlsVerified = false
  } else if (env.DATABASE_CA_CERT) {
    ssl = { ca: env.DATABASE_CA_CERT.replace(/\\n/g, '\n'), rejectUnauthorized: true }
  } else if (/\.supabase\.(com|co)$/.test(host)) {
    ssl = { rejectUnauthorized: false }
    tlsVerified = false
  } else {
    ssl = { rejectUnauthorized: true }
  }
  return { connectionString: url.toString(), ssl, tlsVerified, host }
}

/** Liest die Verbindungs-URL aus den üblichen Variablennamen. */
export function databaseUrlFromEnv(env = process.env) {
  return env.DATABASE_URL || env.POSTGRES_URL || env.POSTGRES_PRISMA_URL || ''
}
