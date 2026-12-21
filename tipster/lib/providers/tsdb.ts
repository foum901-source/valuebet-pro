// TheSportsDB (Community-Datenbank, kostenloser öffentlicher Schlüssel "123", ohne Konto) für DEL2, OKTAGON und Boxen (V7.4).
// STATUS: Am 21.12.2026 an echten Antworten geprüft (Browser): DEL2 (Liga 4936, Saison "2026-2027"), OKTAGON (5702, Saison "2026"), Boxen (4445).
// Grenzen des freien Schlüssels (gemessen): eventsnextleague liefert 1 Event, eventsday höchstens 3 je Tag, eventsseason höchstens 15,
// eventsround liefert den ganzen Spieltag (DEL2: 7 Spiele). Kein Live-Stand: Ergebnisse erscheinen erst nach Spielende, wenn die Gemeinschaft sie einträgt.
// Uhrzeit: strTimestamp ist UTC (strTime 13:30, strTimeLocal 14:30 in Deutschland im Winter). "00:00:00" ohne Ortszeit heißt: Uhrzeit unbekannt.
// Nutzungsbedingungen für kommerzielle Nutzung NICHT geprüft. Ohne Gewähr: Einträge stammen von Freiwilligen.
import type { RawMatch } from "./espn";
import { memo } from "../memo";

const B = process.env.TSDB_BASE ?? "https://www.thesportsdb.com/api/v1/json/123"; // TSDB_BASE nur für lokale Tests
type TsdbLeague = { id: string; mode: "runden" | "termine" | "tage"; kind: "team" | "kampfabend" | "kampf" };
export const TSDB: Record<string, TsdbLeague> = {
  "ger.del2": { id: "4936", mode: "runden", kind: "team" },
  oktagon: { id: "5702", mode: "termine", kind: "kampfabend" },
  boxen: { id: "4445", mode: "tage", kind: "kampf" },
};
export const isTsdb = (slug: string) => slug in TSDB;

const str = (v: unknown, max = 80) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");
const int = (v: unknown): number | undefined => { const n = typeof v === "string" && /^\d{1,3}$/.test(v.trim()) ? Number(v) : typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1000 ? v : undefined; return n; };
const img = (u: unknown) => { try { const x = new URL(String(u)); return x.protocol === "https:" && (x.hostname === "thesportsdb.com" || x.hostname.endsWith(".thesportsdb.com")) ? x.toString() : undefined; } catch { return undefined; } };

/** "Oktagon 100 Jotko vs Muradov" → Titel "Oktagon 100", Hauptkampf "Jotko gegen Muradov". */
export function splitCard(name: string): { title: string; main?: string } {
  const m = name.match(/^(.*?\d+)\s+(.+?)\s+vs\.?\s+(.+)$/i);
  return m ? { title: m[1].trim(), main: `${m[2].trim()} gegen ${m[3].trim()}` } : { title: name };
}
/** "Tyson Fury vs Arslanbek Makhmudov" → zwei Namen. Ohne "vs" (zum Beispiel "U Next Boxing 5") gibt es keine Paarung. */
export function splitBout(name: string): [string, string] | null {
  const m = name.match(/^(.+?)\s+vs\.?\s+(.+?)(\s+(II|III|IV|2|3))?$/i);
  return m ? [m[1].trim(), m[2].trim() + (m[3] ? m[3] : "")] : null;
}

/** Ein Eintrag der Quelle in der gemeinsamen Spielform. Ein vergangenes Spiel ohne Ergebnis wird weggelassen (kein erfundener Zustand). */
export function parseTsdbEvent(x: any, slug: string, now = Date.now()): RawMatch | null {
  const lg = TSDB[slug]; if (!lg) return null;
  const id = str(x?.idEvent, 20); if (!/^\d+$/.test(id)) return null;
  const ts = str(x?.strTimestamp, 30), t = Date.parse(ts ? (/(Z|[+-]\d{2}:?\d{2})$/.test(ts) ? ts : `${ts}Z`) : "");
  if (!Number.isFinite(t)) return null;
  const st = str(x?.strStatus, 20).toUpperCase(), postponed = str(x?.strPostponed, 5) === "yes";
  const timeUnknown = /T00:00:00/.test(ts) && (!str(x?.strTimeLocal, 10) || str(x?.strTimeLocal, 10) === "00:00:00");
  let home = "", away = "", sub: string | undefined, solo = false;
  if (lg.kind === "team") { home = str(x?.strHomeTeam); away = str(x?.strAwayTeam); }
  else if (lg.kind === "kampfabend") { const c = splitCard(str(x?.strEvent, 120)); home = c.title; away = c.main ? `Hauptkampf: ${c.main}` : "Kampfabend"; solo = true; sub = [str(x?.strVenue, 50), str(x?.strCity, 40)].filter(Boolean).join(", ") || undefined; }
  else { const b = splitBout(str(x?.strEvent, 120)); if (!b) return null; [home, away] = b; sub = str(x?.strVenue, 50) || undefined; }
  if (!home || !away) return null;
  const hs = int(x?.intHomeScore), as = int(x?.intAwayScore), final = ["FT", "AOT", "AP", "AET", "PEN", "MATCH FINISHED"].includes(st);
  const base = { id: `${slug}:${id}`, slug, home, away, kickoff: new Date(t).toISOString(), asOf: undefined as string | undefined, sub, timeUnknown: timeUnknown || undefined,
    homeLogo: lg.kind === "team" ? img(x?.strHomeTeamBadge) : undefined, awayLogo: lg.kind === "team" ? img(x?.strAwayTeamBadge) : undefined, venue: str(x?.strVenue, 60) || undefined, ...(solo ? { solo: true } : {}) };
  if (st === "CANC" || st === "ABD") return { ...base, state: "post", sname: "STATUS_CANCELED" };
  if (postponed || st === "PST") return { ...base, state: "post", sname: "STATUS_POSTPONED" };
  if (lg.kind === "team" && final && hs !== undefined && as !== undefined)
    return { ...base, state: "post", done: true, homeScore: hs, awayScore: as, sname: st === "AP" || st === "PEN" ? "STATUS_FINAL_PEN" : "STATUS_FINAL", detail: st === "AOT" || st === "AET" ? "Final/OT" : "Final" };
  // Ohne Ergebnis in der Quelle: bis 6 Stunden nach Beginn "angesetzt" mit Hinweis (kein Live-Stand bei TheSportsDB), danach "Ende, Ergebnis fehlt".
  // Nie ein erfundener Stand, nie ein erfundener Sieger. Kämpfe: Die Quelle trägt keine Sieger verlässlich ein.
  if (t < now - 6 * 3600e3) return { ...base, state: "post", sname: "STATUS_NO_RESULT" };
  if (t < now) return { ...base, state: "pre", result: "Begonnen laut Plan · kein Live-Stand in der Quelle" };
  return { ...base, state: "pre" };
}

async function get(path: string, _revalidate: number): Promise<any> {
  // Kein Datencache von Next: Der einzige Zwischenspeicher ist memo (30 Minuten), damit die Abrufzeit (asOf) stimmt.
  const r = await fetch(`${B}/${path}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
const list = (j: any): any[] => (Array.isArray(j?.events) ? j.events : []);
/** Alle bekannten Events um heute herum (Fenster), drei bis sechs Abrufe, sechs Stunden zwischengespeichert. */
export async function tsdbWindow(slug: string, now = Date.now()): Promise<RawMatch[]> {
  const lg = TSDB[slug]; if (!lg) return [];
  const rows: any[] = [];
  if (lg.mode === "tage") {
    // Boxen: je Tag höchstens drei Kämpfe (Grenze des freien Schlüssels). 10 Tage ab gestern.
    const days = Array.from({ length: 10 }, (_, i) => new Date(now + (i - 1) * 864e5).toISOString().slice(0, 10));
    const res = await Promise.allSettled(days.map((d) => get(`eventsday.php?d=${d}&l=${lg.id}`, 6 * 3600)));
    const bad = res.find((r): r is PromiseRejectedResult => r.status === "rejected");
    if (bad) throw new Error(`teilweise nicht erreichbar (${bad.reason?.message ?? "Fehler"})`); // Lücken nie still speichern
    for (const r of res) if (r.status === "fulfilled") rows.push(...list(r.value));
  } else {
    const next = list(await get(`eventsnextleague.php?id=${lg.id}`, 6 * 3600))[0];
    const round = int(next?.intRound), season = str(next?.strSeason, 12);
    if (!round || !/^\d{4}(-\d{4})?$/.test(season)) return [];
    const rounds = lg.mode === "runden" ? [round - 2, round - 1, round, round + 1, round + 2, round + 3] : [round - 1, round, round + 1, round + 2, round + 3];
    const res = await Promise.allSettled(rounds.filter((r) => r > 0).map((r) => get(`eventsround.php?id=${lg.id}&r=${r}&s=${season}`, 6 * 3600)));
    const bad = res.find((r): r is PromiseRejectedResult => r.status === "rejected");
    if (bad) throw new Error(`teilweise nicht erreichbar (${bad.reason?.message ?? "Fehler"})`);
    for (const r of res) if (r.status === "fulfilled") rows.push(...list(r.value));
  }
  const seen = new Set<string>(), out: RawMatch[] = [], asOf = new Date().toISOString();
  for (const x of rows) { const m = parseTsdbEvent(x, slug, now); if (m && !seen.has(m.id)) { seen.add(m.id); out.push({ ...m, asOf }); } }
  return out;
}
/** Ein Tag (UTC-Datum JJJJMMTT) aus dem Fenster. */
export async function tsdbDay(slug: string, date: string): Promise<RawMatch[]> {
  const d = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
  // Ein Fenster je Wettbewerb und Serverprozess für 30 Minuten: Die Tagesabfragen der Übersicht (7 bis 30 Tage) teilen sich einen Abruf.
  // So bleibt die Zahl der Anfragen weit unter der Grenze des freien Schlüssels (30 je Minute).
  return (await memo(`tsdb:${slug}`, 30 * 60e3, () => tsdbWindow(slug))).filter((m) => m.kickoff.slice(0, 10) === d);
}
