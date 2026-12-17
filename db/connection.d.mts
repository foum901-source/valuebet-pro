export function resolveConnection(
  connectionString: string,
  env?: Record<string, string | undefined>,
): {
  connectionString: string
  ssl: false | { ca?: string; rejectUnauthorized: boolean }
  tlsVerified: boolean
  host: string
}

export function databaseUrlFromEnv(env?: Record<string, string | undefined>): string
