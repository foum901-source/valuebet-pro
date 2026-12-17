/** Fehler mit HTTP-Status, stabilem Code und einer deutschen, für Nutzer bestimmten Meldung. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
    public readonly headers?: Record<string, string>,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

export const badRequest = (message: string, details?: unknown) => new HttpError(400, 'bad_request', message, details)
export const unauthorized = (message = 'Bitte melde dich an.') => new HttpError(401, 'unauthorized', message)
export const forbidden = (message = 'Dafür fehlt dir die Berechtigung.') => new HttpError(403, 'forbidden', message)
export const notFound = (message = 'Nicht gefunden.') => new HttpError(404, 'not_found', message)
export const conflict = (message: string, details?: unknown) => new HttpError(409, 'conflict', message, details)
export const tooManyRequests = (message: string, retryAfterSeconds: number) =>
  new HttpError(429, 'rate_limited', message, { retryAfterSeconds }, { 'retry-after': String(Math.max(1, Math.ceil(retryAfterSeconds))) })
export const unavailable = (code: string, message: string) => new HttpError(503, code, message)
