import { NextResponse, type NextRequest } from 'next/server'

/**
 * Läuft vor jeder Seitenanfrage:
 *  1. setzt eine strenge Content-Security-Policy mit einmaligem Nonce,
 *  2. leitet Besucher ohne Sitzungs-Cookie zur Anmeldung um.
 * Die eigentliche Prüfung der Sitzung passiert serverseitig im Layout und in jeder API-Route –
 * das Cookie allein gewährt keinen Zugriff.
 */

const SESSION_COOKIES = ['__Host-vbp_session', 'vbp_session']
const PUBLIC_PATHS = ['/login', '/einrichtung', '/einladung', '/offline']

function buildCsp(nonce: string, isDev: boolean): string {
  const directives = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? ` 'unsafe-eval'` : ''}`,
    // Inline-Styles (z. B. berechnete Breiten in Diagrammen) sind erlaubt; Skripte nicht.
    `style-src 'self' 'unsafe-inline'`,
    // Vereins- und Nachrichtenbilder kommen von vielen Anbietern, daher https allgemein.
    `img-src 'self' data: blob: https:`,
    `font-src 'self'`,
    `connect-src 'self'`,
    `manifest-src 'self'`,
    `worker-src 'self'`,
    `media-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
  ]
  if (!isDev) directives.push('upgrade-insecure-requests')
  return directives.join('; ')
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name))

  if (!isPublic && !hasSession) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = pathname === '/' ? '' : `?next=${encodeURIComponent(pathname + search)}`
    return NextResponse.redirect(url)
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const csp = buildCsp(nonce, process.env.NODE_ENV === 'development')

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set('Content-Security-Policy', csp)
  // Private App: nicht in Suchmaschinen aufnehmen.
  response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return response
}

export const config = {
  matcher: [
    {
      // Alles außer API, statischen Dateien, Icons, Manifest und Service Worker.
      source: '/((?!api/|_next/static|_next/image|icons/|fonts/|favicon.ico|apple-touch-icon|manifest.webmanifest|sw.js|robots.txt).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
}
