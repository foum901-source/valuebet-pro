/** Zeitzonen-Hilfen (rein, ohne Browserzugriff). Die Zeitzone kommt vom Gerät der Person (Cookie "tp_tz"), Standard Berlin. */
export const DEFAULT_TZ = "Europe/Berlin";
export const TZ_COOKIE = "tp_tz";
/** Nur echte IANA-Zeitzonen ("Africa/Casablanca"). Alles andere fällt auf Berlin zurück (Cookie-Inhalt ist nicht vertrauenswürdig). */
export function validTz(v: unknown): string {
  if (typeof v !== "string" || v.length > 40 || !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(v)) return DEFAULT_TZ;
  try { new Intl.DateTimeFormat("de-DE", { timeZone: v }); return v; } catch { return DEFAULT_TZ; }
}
/** Datumsschlüssel JJJJMMTT in der Zeitzone tz. */
export const ymdIn = (d: Date, tz: string = DEFAULT_TZ) => d.toLocaleDateString("sv-SE", { timeZone: validTz(tz) }).replaceAll("-", "");
/** Uhrzeit HH:MM in der Zeitzone tz. */
export const timeIn = (iso: string, tz: string = DEFAULT_TZ) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: validTz(tz) });
/** Heute nur Uhrzeit, sonst mit Wochentag und Datum. */
export function whenIn(iso: string, tz: string = DEFAULT_TZ, now: Date = new Date()): string {
  const z = validTz(tz);
  return ymdIn(new Date(iso), z) === ymdIn(now, z) ? timeIn(iso, z) : `${new Date(iso).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: z })} ${timeIn(iso, z)}`;
}
/** Datumsschlüssel verschieben (Kalendertage, unabhängig von der Zeitzone). */
export const shiftYmd = (ymd: string, n: number) => new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(4, 6) - 1, +ymd.slice(6, 8) + n)).toISOString().slice(0, 10).replaceAll("-", "");
