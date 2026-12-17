import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'ValueBet Pro',
    short_name: 'ValueBet',
    description: 'Private Sportanalyse für vier Personen. 18+ | Keine Wettberatung.',
    lang: 'de',
    dir: 'ltr',
    start_url: '/?quelle=pwa',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'portrait-primary',
    background_color: '#070a10',
    theme_color: '#070a10',
    categories: ['sports'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Spiele heute', short_name: 'Spiele', url: '/spiele' },
      { name: 'Value AI', short_name: 'Value AI', url: '/ai' },
      { name: 'Wetttagebuch', short_name: 'Tagebuch', url: '/ich/tagebuch' },
    ],
  }
}
