import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

/**
 * Passwort-Hashing mit scrypt (speicherhart, in Node.js eingebaut).
 * Parameter nach OWASP Password Storage Cheat Sheet: N = 2^15, r = 8, p = 3.
 * Format: scrypt$N$r$p$<salt b64url>$<hash b64url>
 */
const N = 2 ** 15
const R = 8
const P = 3
const KEYLEN = 32

function derive(password: string, salt: Buffer, n: number, r: number, p: number, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, keylen, { N: n, r, p, maxmem: 256 * n * r }, (err, key) =>
      err ? reject(err) : resolve(key),
    )
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await derive(password, salt, N, R, P, KEYLEN)
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64url')}$${key.toString('base64url')}`
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  if (!stored) {
    // Gleicher Rechenaufwand wie bei einem echten Konto, damit die Antwortzeit nichts verrät.
    await derive(password, DUMMY_SALT, N, R, P, KEYLEN)
    return false
  }
  const parts = stored.split('$')
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false
  const [, n, r, p, saltB64, hashB64] = parts
  const expected = Buffer.from(hashB64!, 'base64url')
  const key = await derive(password, Buffer.from(saltB64!, 'base64url'), Number(n), Number(r), Number(p), expected.length)
  return key.length === expected.length && timingSafeEqual(key, expected)
}

const DUMMY_SALT = Buffer.alloc(16, 7)

// Sehr häufige Passwörter und naheliegende Begriffe aus dem Umfeld der App.
const BLOCKLIST = new Set([
  'passwort1234',
  'password1234',
  '123456789012',
  '1234567890123',
  'qwertzuiop12',
  'qwertyuiop12',
  'valuebetpro1',
  'valuebetpro12',
  'valuebetpro123',
  'fussball1234',
  'bundesliga123',
  'iloveyou1234',
  'administrator',
  'hallohallo12',
])

export const PASSWORD_MIN_LENGTH = 12
export const PASSWORD_MAX_LENGTH = 200

/** Prüft ein neues Passwort. Liefert eine deutsche Fehlermeldung oder null, wenn es in Ordnung ist. */
export function passwordProblem(password: string, username?: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `Das Passwort braucht mindestens ${PASSWORD_MIN_LENGTH} Zeichen.`
  if (password.length > PASSWORD_MAX_LENGTH) return `Das Passwort darf höchstens ${PASSWORD_MAX_LENGTH} Zeichen haben.`
  const lower = password.toLowerCase()
  if (BLOCKLIST.has(lower)) return 'Dieses Passwort ist zu verbreitet. Bitte wähle ein anderes.'
  if (new Set(lower).size < 5) return 'Das Passwort besteht aus zu wenigen verschiedenen Zeichen.'
  if (username && username.length >= 3 && lower.includes(username.toLowerCase())) {
    return 'Das Passwort darf deinen Benutzernamen nicht enthalten.'
  }
  return null
}
