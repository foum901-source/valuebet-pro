/** Einheitliches Antwortformat der API und der Client-Aufruf dazu. */

export interface ApiOk<T> {
  ok: true
  data: T
}

export interface ApiFail {
  ok: false
  error: { code: string; message: string; details?: unknown }
}

export type ApiResponse<T> = ApiOk<T> | ApiFail

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export const CSRF_HEADER = 'x-vbp-csrf'

interface ApiInit extends Omit<RequestInit, 'body'> {
  /** Wird als JSON gesendet. */
  json?: unknown
  body?: BodyInit
}

/**
 * Ruft einen Endpunkt der eigenen API auf und liefert `data` – oder wirft einen `ApiError`
 * mit deutscher Meldung. Bei abgelaufener Sitzung wird zur Anmeldung umgeleitet.
 */
export async function api<T>(path: string, init: ApiInit = {}): Promise<T> {
  const { json, headers, ...rest } = init
  const h = new Headers(headers)
  h.set(CSRF_HEADER, '1')
  let body = init.body
  if (json !== undefined) {
    h.set('content-type', 'application/json')
    body = JSON.stringify(json)
  }

  let res: Response
  try {
    res = await fetch(path, { ...rest, body, headers: h, credentials: 'same-origin', cache: 'no-store' })
  } catch {
    throw new ApiError(0, 'offline', 'Keine Verbindung zum Server. Bitte Internetverbindung prüfen.')
  }

  let payload: ApiResponse<T> | null = null
  try {
    payload = (await res.json()) as ApiResponse<T>
  } catch {
    // keine JSON-Antwort
  }

  if (res.status === 401 && typeof window !== 'undefined' && !path.startsWith('/api/auth/')) {
    const next = encodeURIComponent(window.location.pathname + window.location.search)
    window.location.assign(`/login?next=${next}`)
  }

  if (!res.ok || !payload || payload.ok === false) {
    const err = payload && payload.ok === false ? payload.error : null
    throw new ApiError(
      res.status,
      err?.code ?? 'unknown',
      err?.message ?? `Der Server hat mit einem Fehler geantwortet (${res.status}).`,
      err?.details,
    )
  }
  return payload.data
}
