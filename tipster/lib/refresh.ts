/** Wann sich eine Seite von selbst neu holt. Reine Regeln (testbar), die Uhr wird übergeben.
 *  live: Es läuft etwas oder beginnt gleich. Die Stände selbst kommen schneller über /api/live, hier geht es um den Rest der Seite (Verlauf, Tabellen).
 *  normal: Spielpläne, Tabellen, Nachrichten. off: Seiten mit knappen Kontingenten (Marktquoten: 250 Abrufe im Monat) oder ohne veränderliche Daten. */
export type RefreshMode = "live" | "normal" | "off";
export const AUTO_MS: Record<Exclude<RefreshMode, "off">, number> = { live: 2 * 60_000, normal: 10 * 60_000 };
/** Höchstens so viele selbsttätige Aktualisierungen pro Stunde und Tab, egal wie viele Seiten offen sind. Der Knopf zählt nicht mit. */
export const MAX_AUTO_PER_HOUR = 30;
/** Millisekunden bis zur nächsten selbsttätigen Aktualisierung, oder null, wenn keine fällig werden soll
 *  (abgeschaltet, Tab verdeckt, Kontingent der Stunde aufgebraucht). Überfällig heißt sofort (0). */
export function nextAuto(o: { mode: RefreshMode; hidden: boolean; lastMs: number; nowMs: number; usedThisHour: number }): number | null {
  if (o.mode === "off" || o.hidden || o.usedThisHour >= MAX_AUTO_PER_HOUR || !Number.isFinite(o.lastMs)) return null;
  return Math.max(0, o.lastMs + AUTO_MS[o.mode] - o.nowMs);
}
/** Zählt Zeitstempel der letzten Stunde. */
export const inLastHour = (stamps: number[], nowMs: number) => stamps.filter((s) => nowMs - s < 3600_000 && s <= nowMs);
/** "Gerade aktualisiert", "Vor 3 Minuten aktualisiert", "Vor 2 Stunden aktualisiert". */
export function updatedLabel(atMs: number, nowMs: number): string {
  if (!Number.isFinite(atMs)) return "Stand unbekannt";
  const s = Math.round((nowMs - atMs) / 1000);
  if (s < 60) return "Gerade aktualisiert";
  const m = Math.floor(s / 60);
  if (m < 60) return `Vor ${m} ${m === 1 ? "Minute" : "Minuten"} aktualisiert`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Vor ${h} ${h === 1 ? "Stunde" : "Stunden"} aktualisiert`;
  const d = Math.floor(h / 24);
  return `Vor ${d} ${d === 1 ? "Tag" : "Tagen"} aktualisiert`;
}
