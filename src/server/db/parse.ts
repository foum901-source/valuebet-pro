/**
 * Wandelt die Textdarstellung eines PostgreSQL-Zeitstempels in einen ISO-8601-String (UTC) um.
 * Beispiele: '2026-12-17 19:00:00+00' → '2026-12-17T19:00:00.000Z',
 *            '2026-06-01 14:30:00.123456+02' → '2026-06-01T12:30:00.123Z'.
 * Zeitstempel ohne Zone (`timestamp`) werden als UTC gelesen.
 */
export function pgTimestampToIso(value: string): string {
  let v = value.trim().replace(' ', 'T')
  if (/[+-]\d\d$/.test(v)) v += ':00' // '+00' → '+00:00'
  else if (/[+-]\d{4}$/.test(v)) v = `${v.slice(0, -2)}:${v.slice(-2)}` // '+0130' → '+01:30'
  else if (!/(Z|[+-]\d\d:\d\d)$/.test(v)) v += 'Z'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) throw new Error(`Unlesbarer Zeitstempel aus der Datenbank: ${value}`)
  return d.toISOString()
}
