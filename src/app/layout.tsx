import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'ValueBet Pro', template: '%s · ValueBet Pro' },
  description: 'Private Sportanalyse für vier Personen. 18+ | Keine Wettberatung.',
  applicationName: 'ValueBet Pro',
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: 'ValueBet Pro', statusBarStyle: 'black-translucent' },
  formatDetection: { telephone: false, date: false, address: false, email: false },
  icons: {
    icon: [
      { url: '/icons/favicon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
}

export const viewport: Viewport = {
  themeColor: '#070a10',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Der Zugriff auf die Anfrage erzwingt dynamisches Rendern; nur so erhalten die
  // Skripte den einmaligen CSP-Nonce aus `proxy.ts`.
  await headers()
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  )
}
