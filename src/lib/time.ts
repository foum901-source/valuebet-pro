/** Zeitfunktionen. Die App rechnet intern in UTC und zeigt alles in Europe/Berlin an. */

export const APP_TZ = 'Europe/Berlin'
const LOCALE = 'de-DE'

type DateInput = Date | string | number

const toDate = (d: DateInput): Date => (d instanceof Date ? d : new Date(d))

const dateKeyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: APP_TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
const timeFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: APP_TZ, hour: '2-digit', minute: '2-digit' })
const dateFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: APP_TZ, day: '2-digit', month: '2-digit', year: 'numeric' })
const dateShortFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: APP_TZ, weekday: 'short', day: '2-digit', month: '2-digit' })
const dateLongFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: APP_TZ, weekday: 'long', day: 'numeric', month: 'long' })
const hourFmt = new Intl.DateTimeFormat('en-GB', { timeZone: APP_TZ, hour: '2-digit', hourCycle: 'h23' })

/** Kalendertag in Berlin als 'YYYY-MM-DD'. */
export function berlinDateKey(d: DateInput = new Date()): string {
  return dateKeyFmt.format(toDate(d))
}

/** Stunde (0–23) in Berlin. */
export function berlinHour(d: DateInput = new Date()): number {
  return Number(hourFmt.format(toDate(d)))
}

/** Abweichung der Zone von UTC in Minuten zu einem Zeitpunkt (Berlin: +60 im Winter, +120 im Sommer). */
export function tzOffsetMinutes(at: Date, timeZone: string = APP_TZ): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(at)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return Math.round((asUtc - Math.floor(at.getTime() / 1000) * 1000) / 60_000)
}

/** UTC-Zeitpunkt, an dem in Berlin der Tag `dateKey` um 00:00 Uhr beginnt. */
export function berlinDayStart(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number)
  if (!y || !m || !d) throw new Error(`Ungültiges Datum: ${dateKey}`)
  const guess = Date.UTC(y, m - 1, d, 0, 0, 0)
  let start = guess - tzOffsetMinutes(new Date(guess)) * 60_000
  // An Tagen mit Zeitumstellung kann der Versatz am Tagesbeginn abweichen.
  start = guess - tzOffsetMinutes(new Date(start)) * 60_000
  return new Date(start)
}

/** Halboffenes UTC-Intervall [Beginn, Ende) eines Berliner Kalendertags (23, 24 oder 25 Stunden lang). */
export function berlinDayRange(dateKey: string): { start: Date; end: Date } {
  return { start: berlinDayStart(dateKey), end: berlinDayStart(addDays(dateKey, 1)) }
}

/** Addiert Kalendertage auf einen 'YYYY-MM-DD'-Schlüssel. */
export function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const t = new Date(Date.UTC(y!, m! - 1, d! + days, 12))
  return t.toISOString().slice(0, 10)
}

export const formatTime = (d: DateInput) => timeFmt.format(toDate(d))
export const formatDate = (d: DateInput) => dateFmt.format(toDate(d))
export const formatDateShort = (d: DateInput) => dateShortFmt.format(toDate(d)).replace(/\.$/, '')
export const formatDateLong = (d: DateInput) => dateLongFmt.format(toDate(d))
export const formatDateTime = (d: DateInput) => `${formatDate(d)}, ${formatTime(d)} Uhr`

/** „Heute“, „Morgen“, „Gestern“ oder ein kurzes Datum. */
export function relativeDay(d: DateInput, now: DateInput = new Date()): string {
  const key = berlinDateKey(d)
  const today = berlinDateKey(now)
  if (key === today) return 'Heute'
  if (key === addDays(today, 1)) return 'Morgen'
  if (key === addDays(today, -1)) return 'Gestern'
  return formatDateShort(d)
}

/** Alter eines Zeitstempels als kurzer Text, z. B. „gerade eben“, „vor 40 s“, „vor 12 Min.“. */
export function formatAge(d: DateInput | null | undefined, now: DateInput = new Date()): string {
  if (d == null) return 'unbekannt'
  const s = Math.max(0, Math.round((toDate(now).getTime() - toDate(d).getTime()) / 1000))
  if (s < 10) return 'gerade eben'
  if (s < 90) return `vor ${s} s`
  const min = Math.round(s / 60)
  if (min < 90) return `vor ${min} Min.`
  const h = Math.round(min / 60)
  if (h < 36) return `vor ${h} Std.`
  return `vor ${Math.round(h / 24)} Tagen`
}

/** Countdown bis zum Anstoß, z. B. „in 2 Std. 5 Min.“. */
export function formatCountdown(target: DateInput, now: DateInput = new Date()): string {
  const s = Math.round((toDate(target).getTime() - toDate(now).getTime()) / 1000)
  if (s <= 0) return 'jetzt'
  const min = Math.floor(s / 60)
  if (min < 1) return 'in unter 1 Min.'
  if (min < 60) return `in ${min} Min.`
  const h = Math.floor(min / 60)
  if (h < 24) return `in ${h} Std. ${min % 60} Min.`
  const days = Math.floor(h / 24)
  return days === 1 ? 'in 1 Tag' : `in ${days} Tagen`
}

export function greetingFor(now: DateInput = new Date()): string {
  const h = berlinHour(now)
  if (h < 5) return 'Gute Nacht'
  if (h < 11) return 'Guten Morgen'
  if (h < 18) return 'Guten Tag'
  return 'Guten Abend'
}
