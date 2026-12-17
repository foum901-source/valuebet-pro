import type { NextConfig } from 'next'

/**
 * Sicherheits-Header, die für jede Antwort gelten. Die Content-Security-Policy
 * mit Nonce wird pro Anfrage in `src/proxy.ts` gesetzt.
 */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Das Entwickler-Symbol würde Screenshots und die mobile Leiste überdecken.
  devIndicators: false,
  poweredByHeader: false,
  // Datenbanktreiber nicht bündeln (native Abhängigkeiten bzw. WASM).
  serverExternalPackages: ['pg', '@electric-sql/pglite'],
  // Die eingebettete Test-Datenbank gehört nicht in das Produktions-Deployment.
  outputFileTracingExcludes: {
    '*': ['node_modules/@electric-sql/**', 'node_modules/@playwright/**', 'node_modules/playwright-core/**'],
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        // Der Service Worker darf nie aus einem alten Cache kommen.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ]
  },
}

export default nextConfig
