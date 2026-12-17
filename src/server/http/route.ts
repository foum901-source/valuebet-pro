import 'server-only'
import { NextResponse, type NextRequest } from 'next/server'
import { ZodError, type ZodType } from 'zod'
import { getDb, type Db } from '../db'
import { DbNotConfiguredError } from '../db/types'
import { CSRF_HEADER, type ApiFail, type ApiOk } from '@/lib/api'
import type { SessionUser } from '@/lib/domain'
import { COOKIE_DEV, COOKIE_SECURE, validateSessionToken } from '../auth/session'
import { HttpError, badRequest, forbidden, tooManyRequests, unauthorized } from './errors'

/**
 * Rahmen für alle API-Routen: Anmeldung prüfen, CSRF-Schutz, Fehler einheitlich
 * beantworten und private Antworten nie zwischenspeichern lassen.
 *
 *   export const GET = userRoute(async ({ db, user }) => ({ ... }))
 *
 * Der Rückgabewert wird als `{ ok: true, data }` gesendet. Eine fertige `Response`
 * (z. B. CSV-Download oder Stream) wird unverändert durchgereicht.
 */

export interface RouteContext<P = Record<string, string>> {
  req: NextRequest
  params: P
  db: Db
  now: Date
  user: SessionUser | null
  sessionId: string | null
}

export interface AuthedContext<P = Record<string, string>> extends RouteContext<P> {
  user: SessionUser
  sessionId: string
}

type NextHandler<P> = (req: NextRequest, ctx: { params: Promise<P> }) => Promise<Response>
type AuthLevel = 'public' | 'user' | 'admin'

const NO_STORE = { 'cache-control': 'no-store, private', 'x-content-type-options': 'nosniff' }

export function ok<T>(data: T, init: { status?: number; headers?: Record<string, string> } = {}): NextResponse {
  const body: ApiOk<T> = { ok: true, data }
  return NextResponse.json(body, { status: init.status ?? 200, headers: { ...NO_STORE, ...init.headers } })
}

export function fail(status: number, code: string, message: string, details?: unknown, headers?: Record<string, string>): NextResponse {
  const body: ApiFail = { ok: false, error: { code, message, ...(details === undefined ? {} : { details }) } }
  return NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } })
}

export function isSecureRequest(req: NextRequest): boolean {
  const proto = req.headers.get('x-forwarded-proto') ?? req.nextUrl.protocol.replace(':', '')
  return proto === 'https'
}

export function sessionTokenFrom(req: NextRequest): string | null {
  return req.cookies.get(COOKIE_SECURE)?.value ?? req.cookies.get(COOKIE_DEV)?.value ?? null
}

export function clientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-vercel-forwarded-for') ?? req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? ''
  return fwd.split(',')[0]?.trim() || 'unknown'
}

/** Schreibende Anfragen müssen vom eigenen Ursprung kommen und den CSRF-Header tragen. */
function assertSameOrigin(req: NextRequest) {
  if (req.headers.get(CSRF_HEADER) !== '1') throw forbidden('Die Anfrage wurde aus Sicherheitsgründen abgelehnt (CSRF-Schutz).')
  const origin = req.headers.get('origin')
  if (origin) {
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
    let originHost: string | null = null
    try {
      originHost = new URL(origin).host
    } catch {
      originHost = null
    }
    if (!host || originHost !== host) throw forbidden('Die Anfrage stammt von einer fremden Seite und wurde abgelehnt.')
  }
  const site = req.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') throw forbidden('Die Anfrage stammt von einer fremden Seite und wurde abgelehnt.')
}

// Einfache Drosselung pro Instanz (Schutz vor Schleifen und Missbrauch; Kostenlimits liegen in der Datenbank).
const buckets = new Map<string, number[]>()
export function rateLimit(key: string, max: number, windowMs: number, now = Date.now()) {
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs)
  if (hits.length >= max) {
    const retry = Math.ceil((windowMs - (now - hits[0]!)) / 1000)
    throw tooManyRequests('Zu viele Anfragen in kurzer Zeit. Bitte einen Moment warten.', retry)
  }
  hits.push(now)
  buckets.set(key, hits)
  if (buckets.size > 2000) buckets.clear()
}

function toResponse(err: unknown, req: NextRequest): NextResponse {
  if (err instanceof HttpError) return fail(err.status, err.code, err.message, err.details, err.headers)
  if (err instanceof ZodError) {
    const issue = err.issues[0]
    const where = issue?.path.length ? ` (${issue.path.join('.')})` : ''
    return fail(400, 'validation', `Die Eingabe ist ungültig${where}.`, err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })))
  }
  if (err instanceof DbNotConfiguredError) {
    return fail(503, 'db_not_configured', 'Die Datenbank ist noch nicht eingerichtet. In Vercel fehlt die Variable DATABASE_URL.')
  }
  // Keine internen Details an den Client; nur ins Server-Log (ohne Anfrageinhalt).
  console.error(`[api] ${req.method} ${req.nextUrl.pathname}:`, err instanceof Error ? `${err.name}: ${err.message}` : err)
  return fail(500, 'internal', 'Da ist etwas schiefgegangen. Der Fehler wurde protokolliert.')
}

function make<P>(level: AuthLevel, handler: (ctx: RouteContext<P>) => unknown): NextHandler<P> {
  return async (req, routeCtx) => {
    try {
      const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(req.method)
      if (mutating) assertSameOrigin(req)

      const db = await getDb()
      const now = new Date()
      // Schreib- und Verwaltungszugriffe prüfen die Sitzung immer frisch gegen die Datenbank.
      const session = await validateSessionToken(db, sessionTokenFrom(req), { fresh: mutating || level === 'admin', now })

      if (level !== 'public') {
        if (!session) throw unauthorized()
        if (level === 'admin' && session.user.role !== 'admin') throw forbidden('Dieser Bereich ist dem Administrator vorbehalten.')
        rateLimit(`u:${session.user.id}:${mutating ? 'w' : 'r'}`, mutating ? 120 : 600, 60_000)
      }

      const params = (await routeCtx.params) ?? ({} as P)
      const result = await handler({ req, params, db, now, user: session?.user ?? null, sessionId: session?.sessionId ?? null })
      if (result instanceof Response) return result
      return ok(result ?? null)
    } catch (err) {
      return toResponse(err, req)
    }
  }
}

export const publicRoute = <P = Record<string, string>>(handler: (ctx: RouteContext<P>) => unknown) => make<P>('public', handler)
export const userRoute = <P = Record<string, string>>(handler: (ctx: AuthedContext<P>) => unknown) =>
  make<P>('user', handler as (ctx: RouteContext<P>) => unknown)
export const adminRoute = <P = Record<string, string>>(handler: (ctx: AuthedContext<P>) => unknown) =>
  make<P>('admin', handler as (ctx: RouteContext<P>) => unknown)

/** Liest und prüft einen JSON-Körper (Standardgrenze 100 kB). */
export async function readJson<T>(req: NextRequest, schema: ZodType<T>, maxBytes = 100_000): Promise<T> {
  const length = Number(req.headers.get('content-length') ?? '0')
  if (length > maxBytes) throw new HttpError(413, 'too_large', 'Die Anfrage ist zu groß.')
  let raw: string
  try {
    raw = await req.text()
  } catch {
    throw badRequest('Die Anfrage konnte nicht gelesen werden.')
  }
  if (raw.length > maxBytes) throw new HttpError(413, 'too_large', 'Die Anfrage ist zu groß.')
  let json: unknown
  try {
    json = raw ? JSON.parse(raw) : {}
  } catch {
    throw badRequest('Die Anfrage enthält kein gültiges JSON.')
  }
  return schema.parse(json)
}

/** Liest und prüft die Query-Parameter. */
export function readQuery<T>(req: NextRequest, schema: ZodType<T>): T {
  return schema.parse(Object.fromEntries(req.nextUrl.searchParams.entries()))
}
