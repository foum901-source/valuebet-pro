/** Erinnerungen vor Anpfiff und Endergebnis-Meldung. Reine Logik, damit sie testbar ist. */
export type Reminder = { device_id: string; fixture_id: string; minutes: number; kickoff: string; home: string | null; away: string | null; sent_at: string | null; result_sent_at: string | null };
export const MIN_MINUTES = 1, MAX_MINUTES = 180;
/** Minuten als ganze Zahl 1 bis 180, sonst null. Kommazahlen werden gerundet. */
export function parseMinutes(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) && Math.round(n) >= MIN_MINUTES && Math.round(n) <= MAX_MINUTES ? Math.round(n) : null;
}
/** Fällig: noch nicht gesendet, Erinnerungszeit erreicht und Anpfiff noch nicht länger als 10 Minuten her (veraltete Erinnerungen nicht nachsenden). */
export function dueReminders(rows: Reminder[], now = Date.now()): Reminder[] {
  return rows.filter((r) => { const k = Date.parse(r.kickoff); return !r.sent_at && Number.isFinite(k) && now >= k - r.minutes * 60000 && now < k + 10 * 60000; });
}
/** Ergebnis fällig: Erinnerung wurde gesetzt, Ergebnis noch nicht gemeldet, Anpfiff mindestens 90 Minuten her und höchstens 12 Stunden. */
export function resultCandidates(rows: Reminder[], now = Date.now()): Reminder[] {
  return rows.filter((r) => { const k = Date.parse(r.kickoff); return !r.result_sent_at && Number.isFinite(k) && now >= k + 90 * 60000 && now < k + 12 * 3600e3; });
}
/** "/link ABC123" oder "/start ABC123" liefert den Code, sonst null. */
export function parseLink(text: unknown): string | null {
  const m = typeof text === "string" ? /^\/(?:link|start)(?:@\w+)?\s+([A-Za-z0-9]{6})\s*$/.exec(text.trim()) : null;
  return m ? m[1].toUpperCase() : null;
}
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function makeCode(): string { const b = crypto.getRandomValues(new Uint8Array(6)); return Array.from(b, (x) => ALPH[x % ALPH.length]).join(""); }
export const reminderText = (r: Pick<Reminder, "home" | "away" | "kickoff" | "minutes">) => `Gleich geht's los: ${r.home ?? "?"} – ${r.away ?? "?"}, Anpfiff ${new Date(r.kickoff).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" })} Uhr (Erinnerung ${r.minutes} Min. vorher).`;
export const resultText = (home: string, away: string, hs: number, as: number) => `Endstand: ${home} ${hs}:${as} ${away}`;
