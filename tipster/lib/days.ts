// Tagesleiste und Überschrift des Sporttags. Die Schlüssel (JJJJMMTT) sind Kalendertage in der Zeitzone der Person; die Beschriftung hängt nur am Schlüssel.
import { shiftYmd } from "./tz";
export type DayChip = { key: string; top: string; num: string };
const at = (key: string) => new Date(Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8), 12));
const f = (key: string, o: Intl.DateTimeFormatOptions) => at(key).toLocaleDateString("de-DE", { ...o, timeZone: "UTC" });
const NEAR: Record<number, string> = { [-1]: "Gestern", 0: "Heute", 1: "Morgen" };
/** Gestern, heute und die nächsten Tage. */
export function dayChips(today: string, back = 1, ahead = 13): DayChip[] {
  return Array.from({ length: back + ahead + 1 }, (_, i) => { const d = i - back, key = shiftYmd(today, d); return { key, top: NEAR[d] ?? f(key, { weekday: "short" }).replace(".", ""), num: f(key, { day: "2-digit", month: "2-digit" }) }; });
}
/** Überschrift und Datumszeile: "Heute" + "Sonntag, 20. Dezember", sonst der Wochentag + "23. Dezember". */
export function dayTitle(key: string, today: string): { title: string; dateLabel: string } {
  const d = [-1, 0, 1].find((n) => shiftYmd(today, n) === key);
  return d !== undefined ? { title: NEAR[d], dateLabel: f(key, { weekday: "long", day: "numeric", month: "long" }) } : { title: f(key, { weekday: "long" }), dateLabel: f(key, { day: "numeric", month: "long" }) };
}
export const one = (v: string | string[] | undefined): string | undefined => (typeof v === "string" ? v : undefined);
/** Events nach Kalendertag in der Zeitzone der Person, mit ausgeschriebenem Datum als Überschrift ("Heute · Sonntag, 20. Dezember"). */
export function byLocalDay<T extends { kickoff: string | null }>(items: T[], tz: string, today: string, ymd: (d: Date, tz: string) => string): { key: string; label: string; items: T[] }[] {
  const out: { key: string; label: string; items: T[] }[] = [];
  for (const e of [...items].sort((a, b) => (a.kickoff ?? "9").localeCompare(b.kickoff ?? "9"))) {
    const key = e.kickoff ? ymd(new Date(e.kickoff), tz) : "offen", last = out[out.length - 1];
    if (last && last.key === key) { last.items.push(e); continue; }
    const t = key === "offen" ? null : dayTitle(key, today);
    out.push({ key, label: !t ? "Zeit offen" : t.title === "Heute" || t.title === "Morgen" || t.title === "Gestern" ? `${t.title} · ${t.dateLabel}` : `${t.title}, ${t.dateLabel}`, items: [e] });
  }
  return out;
}
/** Spielplan-Fenster: heute und die folgenden span-1 Kalendertage in der Zeitzone der Person. Doppelte fallen heraus, auch über Abschnittsgrenzen (seen wird fortgeschrieben). */
export function inWindow<T extends { id: string; kickoff: string }>(items: T[], tz: string, today: string, span: number, seen: Set<string>, ymd: (d: Date, tz: string) => string): T[] {
  const end = shiftYmd(today, span - 1);
  return items.filter((m) => { const k = ymd(new Date(m.kickoff), tz); if (k < today || k > end || seen.has(m.id)) return false; seen.add(m.id); return true; });
}
