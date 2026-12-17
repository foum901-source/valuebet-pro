export interface MigrationClient {
  query: (text: string, params?: unknown[]) => Promise<{ rows: any[] }>
  exec: (text: string) => Promise<unknown>
}

export const MIGRATIONS_DIR: string

export function listMigrations(dir?: string): Promise<{ name: string; sql: string; checksum: string }[]>

export function runMigrations(
  client: MigrationClient,
  options?: { dir?: string; log?: (msg: string) => void },
): Promise<{ applied: string[]; skipped: string[] }>

export { resolveConnection, databaseUrlFromEnv } from './connection.mjs'
