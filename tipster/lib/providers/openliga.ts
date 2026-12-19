// OpenLigaDB-Provider (freie Community-Quelle ohne Konto) für die 3. Liga, weil ESPN dafür keine Daten liefert.
// STATUS: Felder am 19.12.2026 über WebFetch geprüft (matchID, matchDateTimeUTC, matchIsFinished, matchResults, goals, team1/team2.teamName, teamIconUrl;
// Tabelle: teamName, matches, goals, opponentGoals, points, won, draw, lost). Live aus der Testumgebung NICHT abrufbar (Shell darf die Quelle nicht erreichen).
// Lizenz/Nutzungsbedingungen für kommerzielle Nutzung sind NICHT geprüft.
import type { RawMatch, Standing } from "./espn";
const B = "https://api.openligadb.de";
export const OPENLIGA_SLUGS: Record<string, string> = { "ger.3": "bl3" };
export const isOpenLiga = (slug: string) => slug in OPENLIGA_SLUGS;
/** Saison startet im Sommer: ab Juli gilt das aktuelle Jahr, davor das Vorjahr. */
export const seasonOf = (now: Date = new Date()) => (now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1);
const MAX_LIVE_MS = 3 * 3600e3, MAX_OPEN_MS = 24 * 3600e3;
const str = (v: unknown, max = 80) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n < 100 ? n : undefined; };
/** Nur https-Bilder, keine fremden Protokolle. */
const img = (u: unknown) => { try { const x = new URL(String(u)); return x.protocol === "https:" ? x.toString() : undefined; } catch { return undefined; } };
/** Wandelt die Antwort in die gemeinsame Spielform um. Ungültige Einträge werden verworfen, nichts wird erfunden. */
export function parseOpenLiga(j: unknown, slug: string, now: Date = new Date()): RawMatch[] {
  const out: RawMatch[] = [];
  for (const x of Array.isArray(j) ? (j as any[]) : []) {
    const id = Number(x?.matchID), t = Date.parse(x?.matchDateTimeUTC ?? ""), home = str(x?.team1?.teamName), away = str(x?.team2?.teamName);
    if (!Number.isInteger(id) || id <= 0 || !Number.isFinite(t) || !home || !away) continue;
    const finished = x?.matchIsFinished === true, age = now.getTime() - t;
    const results: any[] = Array.isArray(x?.matchResults) ? x.matchResults : [], goals: any[] = Array.isArray(x?.goals) ? x.goals : [];
    const end = results.find((r) => r?.resultTypeID === 2); // nur das Endergebnis, nie die Halbzeit
    const lastGoal = goals.length ? [...goals].sort((a, b) => (num(a?.scoreTeam1) ?? 0) + (num(a?.scoreTeam2) ?? 0) - ((num(b?.scoreTeam1) ?? 0) + (num(b?.scoreTeam2) ?? 0))).pop() : undefined;
    let state: RawMatch["state"], clock: string | undefined, hs: number | undefined, as: number | undefined;
    if (finished) { state = "post"; hs = num(end?.pointsTeam1); as = num(end?.pointsTeam2); }
    else if (age >= 0 && age < MAX_OPEN_MS) { state = "in"; clock = age < MAX_LIVE_MS ? "läuft" : "Ergebnis noch nicht gemeldet"; hs = num(lastGoal?.scoreTeam1); as = num(lastGoal?.scoreTeam2); }
    else state = "pre"; // später als 24 h ohne Meldung: kein "beendet" behaupten (verlegt oder Daten fehlen)
    out.push({ id: `${slug}:${id}`, slug, home, away, kickoff: new Date(t).toISOString(), state, clock, homeScore: hs, awayScore: as, homeLogo: img(x?.team1?.teamIconUrl), awayLogo: img(x?.team2?.teamIconUrl) });
  }
  return out;
}
export function parseOpenLigaTable(j: unknown): Standing[] {
  const out: Standing[] = [];
  (Array.isArray(j) ? (j as any[]) : []).forEach((e, i) => {
    const team = str(e?.teamName), gp = Number(e?.matches), gf = Number(e?.goals), ga = Number(e?.opponentGoals);
    if (!team || ![gp, gf, ga].every(Number.isFinite) || gp <= 0) return;
    const o = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : undefined);
    out.push({ team, gp, gf, ga, rank: i + 1, pts: o(e?.points), w: o(e?.won), d: o(e?.draw), l: o(e?.lost) });
  });
  return out;
}
async function getJson(url: string, revalidate: number) {
  const r = await fetch(url, revalidate === 0 ? { cache: "no-store", signal: AbortSignal.timeout(8000) } : { next: { revalidate }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`OpenLigaDB HTTP ${r.status}`);
  return r.json();
}
/** Spiele eines UTC-Tages (JJJJMMTT). Live (revalidate 0) nur über den kleinen aktuellen Spieltag, sonst über die Saison (10 Minuten gemerkt). */
export async function openLigaDay(slug: string, date: string, revalidate: number, now: Date = new Date()): Promise<RawMatch[]> {
  const code = OPENLIGA_SLUGS[slug];
  if (!code || !/^\d{8}$/.test(date)) return [];
  const j = await getJson(revalidate === 0 ? `${B}/getmatchdata/${code}` : `${B}/getmatchdata/${code}/${seasonOf(now)}`, revalidate);
  return parseOpenLiga(j, slug, now).filter((m) => m.kickoff.slice(0, 10).replaceAll("-", "") === date);
}
export async function openLigaTable(slug: string, now: Date = new Date()): Promise<Standing[]> {
  const code = OPENLIGA_SLUGS[slug];
  return code ? parseOpenLigaTable(await getJson(`${B}/getbltable/${code}/${seasonOf(now)}`, 3600)) : [];
}
