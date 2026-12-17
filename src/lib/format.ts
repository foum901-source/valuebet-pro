/** Anzeigeformate: Euro (aus ganzzahligen Cent), Dezimalquoten, Prozent. */

const LOCALE = 'de-DE'
const euroFmt = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'EUR' })
const euroFmt0 = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const oddsFmt = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function formatEuro(cents: number, options: { sign?: boolean; whole?: boolean } = {}): string {
  const text = (options.whole ? euroFmt0 : euroFmt).format(Math.abs(cents) / 100)
  if (cents < 0) return `−${text}`
  return options.sign && cents > 0 ? `+${text}` : text
}

/** Liest eine Eingabe wie „12,50“, „12.5“ oder „1.234,56 €“ und liefert Cent – oder null bei ungültiger Eingabe. */
export function parseEuroToCents(input: string): number | null {
  let s = input.replace(/[€\s]/g, '').trim()
  if (!s) return null
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null
  const [whole, frac = ''] = s.replace('-', '').split('.')
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, '0'))
  return s.startsWith('-') ? -cents : cents
}

export function formatOdds(odds: number | null | undefined): string {
  return odds == null || !Number.isFinite(odds) ? '–' : oddsFmt.format(odds)
}

/** Liest eine Dezimalquote wie „2,10“ oder „2.1“; null, wenn sie nicht größer als 1 ist. */
export function parseOdds(input: string): number | null {
  const n = Number(input.replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 1 && n < 1000 ? Math.round(n * 1000) / 1000 : null
}

/** Wahrscheinlichkeit (0–1) als Prozenttext. */
export function formatPercent(p: number | null | undefined, digits = 1): string {
  if (p == null || !Number.isFinite(p)) return '–'
  return `${(p * 100).toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits })} %`
}

/** Anteil mit Vorzeichen, z. B. Erwartungswert +5,0 %. */
export function formatSignedPercent(p: number | null | undefined, digits = 1): string {
  if (p == null || !Number.isFinite(p)) return '–'
  const text = `${Math.abs(p * 100).toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits })} %`
  if (p > 0) return `+${text}`
  if (p < 0) return `−${text}`
  return text
}

export function formatNumber(n: number | null | undefined, digits = 0): string {
  if (n == null || !Number.isFinite(n)) return '–'
  return n.toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase()
}
