// Erzeugt App-Icons, Favicon und iOS-Startbilder aus der Bildmarke.
// Aufruf: node scripts/generate-icons.mjs
import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons')
await mkdir(out, { recursive: true })

/** Bildmarke (Mittelkreis, Mittellinie, V mit Ball) in einem 48er-Raster, ohne Hintergrund. */
const mark = `
  <circle cx="24" cy="24" r="12.5" stroke="#F5F7FA" stroke-opacity=".22" stroke-width="1.25" fill="none"/>
  <path d="M4 24h40" stroke="#F5F7FA" stroke-opacity=".22" stroke-width="1.25"/>
  <path d="M12.5 15.5 21.8 33.5 34.6 13.4" stroke="#00E6A0" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <circle cx="35.6" cy="12" r="3.4" fill="#F5F7FA"/>`

const background = (size) => `
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0D1626"/><stop offset="1" stop-color="#070A10"/>
    </linearGradient>
    <radialGradient id="l" cx="50%" cy="0%" r="75%">
      <stop offset="0" stop-color="#4285FF" stop-opacity=".22"/><stop offset="1" stop-color="#4285FF" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#g)"/>
  <rect width="${size}" height="${size}" fill="url(#l)"/>`

/** Quadratisches Icon; `inset` = Anteil der Fläche, den die Marke einnimmt. */
const iconSvg = (size, inset) => {
  const s = (size * inset) / 48
  const o = (size - 48 * s) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    ${background(size)}
    <g transform="translate(${o} ${o}) scale(${s})">${mark}</g>
  </svg>`
}

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
  <rect x="1" y="1" width="46" height="46" rx="12" fill="#0B121C"/>
  ${mark}
</svg>`

const splashSvg = (w, h) => {
  const m = Math.round(Math.min(w, h) * 0.26)
  const s = m / 48
  const x = (w - m) / 2
  const y = h * 0.4 - m / 2
  const fs = Math.round(m * 0.34)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0A1420"/><stop offset=".6" stop-color="#0B2019"/><stop offset="1" stop-color="#070A10"/>
      </linearGradient>
      <radialGradient id="l" cx="50%" cy="-5%" r="70%">
        <stop offset="0" stop-color="#D2E6FF" stop-opacity=".16"/><stop offset="1" stop-color="#D2E6FF" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#g)"/>
    <rect width="${w}" height="${h}" fill="url(#l)"/>
    <rect x="${x}" y="${y}" width="${m}" height="${m}" rx="${m * 0.25}" fill="#0B121C"/>
    <g transform="translate(${x} ${y}) scale(${s})">${mark}</g>
    <text x="${w / 2}" y="${y + m + fs * 1.5}" text-anchor="middle" font-family="Arial Narrow, Helvetica Neue, Arial, sans-serif" font-weight="700" font-size="${fs}" fill="#F5F7FA" letter-spacing="${fs * 0.02}">ValueBet <tspan fill="#00E6A0">Pro</tspan></text>
  </svg>`
}

const png = (svg, file) => sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(path.join(out, file))

await writeFile(path.join(out, 'favicon.svg'), faviconSvg)
await png(iconSvg(32, 0.86), 'icon-32.png')
await png(iconSvg(192, 0.78), 'icon-192.png')
await png(iconSvg(512, 0.78), 'icon-512.png')
// Maskable: Motiv innerhalb der sicheren Zone (mittlere 60 %), Hintergrund randlos.
await png(iconSvg(512, 0.58), 'icon-maskable-512.png')
// iOS rundet selbst ab; daher randloser Hintergrund ohne Transparenz.
await png(iconSvg(180, 0.72), 'apple-touch-icon.png')

// iOS-Startbilder (Hochformat) für gängige Geräte: [CSS-Breite, CSS-Höhe, Pixelverhältnis]
export const SPLASH_DEVICES = [
  [440, 956, 3], // iPhone 16 Pro Max
  [402, 874, 3], // iPhone 16 Pro
  [430, 932, 3], // iPhone 16 Plus, 15 Pro Max, 15 Plus, 14 Pro Max
  [393, 852, 3], // iPhone 16, 15, 15 Pro, 14 Pro
  [390, 844, 3], // iPhone 14, 13, 12
  [428, 926, 3], // iPhone 14 Plus, 13 Pro Max
  [375, 812, 3], // iPhone 13 mini, X, XS, 11 Pro
  [414, 896, 2], // iPhone 11, XR
  [375, 667, 2], // iPhone SE
  [820, 1180, 2], // iPad Air
  [1024, 1366, 2], // iPad Pro 12,9"
]
for (const [w, h, r] of SPLASH_DEVICES) {
  await png(splashSvg(w * r, h * r), `splash-${w}x${h}@${r}x.png`)
}
console.log(`Icons und Startbilder geschrieben nach ${out}`)
