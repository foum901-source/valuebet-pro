/** Reine Hilfsfunktionen für die Startseite: Suche, Schnellfilter, Gruppierung nach Uhrzeit. */
export const berlinYmd = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" }).replaceAll("-", "");
const weekdayOf = (d: Date) => d.toLocaleDateString("en-US", { weekday: "short", timeZone: "Europe/Berlin" });
export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
/** Suche nach Team oder Wettbewerb, ohne Rücksicht auf Groß-/Kleinschreibung und Akzente. Leere Suche trifft alles. */
export function matchesQuery(m: { home: string; away: string; league: string }, q: string): boolean {
  const n = norm(q.slice(0, 60));
  return !n || [m.home, m.away, m.league].some((x) => norm(x ?? "").includes(n));
}
export type Quick = "heute" | "morgen" | "wochenende";
export const isQuick = (v: unknown): v is Quick => v === "heute" || v === "morgen" || v === "wochenende";
/** Datumsschlüssel (JJJJMMTT, Berlin) für den Schnellfilter. Am Wochenende selbst zählen nur die noch kommenden Tage. */
export function quickDays(kind: Quick, now: Date = new Date()): string[] {
  const day = (i: number) => berlinYmd(new Date(now.getTime() + i * 86400e3));
  if (kind === "heute") return [day(0)];
  if (kind === "morgen") return [day(1)];
  const wd = weekdayOf(now);
  if (wd === "Sat") return [day(0), day(1)];
  if (wd === "Sun") return [day(0)];
  const toSat = (6 - ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd) + 7) % 7;
  return [day(toSat), day(toSat + 1)];
}
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
/** Spiele nach Anstoßzeit gruppiert, früheste zuerst. Ungültige Zeiten landen unter "Zeit unbekannt" am Ende. */
export function groupByTime<T extends { kickoff: string }>(ms: T[]): { label: string; matches: T[] }[] {
  const ok = ms.filter((m) => Number.isFinite(Date.parse(m.kickoff))).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
  const out: { label: string; matches: T[] }[] = [];
  for (const m of ok) { const l = hhmm(m.kickoff), last = out[out.length - 1]; if (last && last.label === l) last.matches.push(m); else out.push({ label: l, matches: [m] }); }
  const bad = ms.filter((m) => !Number.isFinite(Date.parse(m.kickoff)));
  if (bad.length) out.push({ label: "Zeit unbekannt", matches: bad });
  return out;
}
