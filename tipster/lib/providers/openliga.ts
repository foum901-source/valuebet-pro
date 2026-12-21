// OpenLigaDB-Provider (freie Community-Quelle ohne Konto, Daten unter ODbL) für 3. Liga, DEL und Frauen-Bundesliga, weil ESPN dafür keine Daten liefert.
// V6.2: DEL ("del") und Frauen-Bundesliga ("ffb1") am 20.12.2026 über WebFetch geprüft: Saison 2026 gepflegt, gleiche Felder. In der DEL ist resultTypeID 2 das Ergebnis
// nach dem 3. Drittel; Verlängerung ("Overtime", AfterExtraTime) und Penaltyschießen ("Penalty", AfterPenalties) stehen als eigene Ergebnisse daneben.
// Am 21.12.2026 an echten Daten (DEL 2026, 14. Spieltag) nachgeprüft: resultTypeKind "HalfTime", "After90Minutes", "AfterExtraTime", "AfterPenalties".
// Die Quelle setzt resultTypeID nicht immer gleich (ein 3. Drittel hatte resultTypeID 1), resultTypeKind ist verlässlicher.
// STATUS: Felder am 19.12.2026 über WebFetch geprüft (matchID, matchDateTimeUTC, matchIsFinished, matchResults, goals, team1/team2.teamName, teamIconUrl;
// Tabelle: teamName, matches, goals, opponentGoals, points, won, draw, lost). Live aus der Testumgebung NICHT abrufbar (Shell darf die Quelle nicht erreichen).
// Lizenz/Nutzungsbedingungen für kommerzielle Nutzung sind NICHT geprüft.
import type { RawMatch, Standing } from "./espn";
import { count, tableStats } from "./stats";
const B = "https://api.openligadb.de";
export const OPENLIGA_SLUGS: Record<string, string> = { "ger.3": "bl3", "ger.del": "del", "ger.w.1": "ffb1" };
export const isOpenLiga = (slug: string) => slug in OPENLIGA_SLUGS;
/** Saison startet im Sommer: ab Juli gilt das aktuelle Jahr, davor das Vorjahr. */
export const seasonOf = (now: Date = new Date()) => (now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1);
const MAX_LIVE_MS = 3 * 3600e3, MAX_OPEN_MS = 24 * 3600e3;
const str = (v: unknown, max = 80) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");
const num = (v: unknown) => { const n = count(v); return n !== undefined && n < 100 ? n : undefined; };
/** Nur https-Bilder, keine fremden Protokolle. */
const img = (u: unknown) => { try { const x = new URL(String(u)); return x.protocol === "https:" ? x.toString() : undefined; } catch { return undefined; } };
/** Wandelt die Antwort in die gemeinsame Spielform um. Ungültige Einträge werden verworfen, nichts wird erfunden. */
export function parseOpenLiga(j: unknown, slug: string, now: Date = new Date()): RawMatch[] {
  const out: RawMatch[] = [];
  for (const x of Array.isArray(j) ? (j as any[]) : []) {
    const id = count(x?.matchID), t = Date.parse(x?.matchDateTimeUTC ?? ""), home = str(x?.team1?.teamName), away = str(x?.team2?.teamName);
    if (!id || !Number.isFinite(t) || !home || !away) continue;
    const finished = x?.matchIsFinished === true, age = now.getTime() - t;
    const results: any[] = Array.isArray(x?.matchResults) ? x.matchResults : [], goals: any[] = Array.isArray(x?.goals) ? x.goals : [];
    // Endstand: nach Penaltyschießen, sonst nach Verlängerung, sonst das reguläre Endergebnis (resultTypeID 2). Nie die Halbzeit.
    const kind = (r: any, re: RegExp, k: string) => r?.resultTypeKind === k || re.test(str(r?.resultName));
    const pen = results.find((r) => kind(r, /penalty|penalt|elfmeter|n\.\s?p\./i, "AfterPenalties")), ot = results.find((r) => kind(r, /overtime|verlängerung|n\.\s?v\./i, "AfterExtraTime"));
    const reg = results.find((r) => r?.resultTypeKind === "After90Minutes") ?? results.find((r) => r?.resultTypeID === 2 && r?.resultTypeKind !== "HalfTime");
    const end = pen ?? ot ?? reg, extra = pen ? "n. P." : ot ? "n. V." : undefined;
    const lastGoal = goals.length ? [...goals].sort((a, b) => (num(a?.scoreTeam1) ?? 0) + (num(a?.scoreTeam2) ?? 0) - ((num(b?.scoreTeam1) ?? 0) + (num(b?.scoreTeam2) ?? 0))).pop() : undefined;
    let state: RawMatch["state"], clock: string | undefined, hs: number | undefined, as: number | undefined;
    if (finished) { state = "post"; hs = num(end?.pointsTeam1); as = num(end?.pointsTeam2);
      // Eishockey endet nie unentschieden: Gleichstand ohne Verlängerung oder Penaltys heißt, die Quelle hat das Ergebnis noch nicht vollständig. Dann kein Endstand.
      if (slug === "ger.del" && hs !== undefined && hs === as && !extra) { hs = undefined; as = undefined; clock = "Ergebnis noch nicht vollständig gemeldet"; } }
    else if (age >= 0 && age < MAX_OPEN_MS) { state = "in"; clock = age < MAX_LIVE_MS ? "läuft" : "Ergebnis noch nicht gemeldet"; hs = num(lastGoal?.scoreTeam1); as = num(lastGoal?.scoreTeam2); }
    else state = "pre"; // später als 24 h ohne Meldung: kein "beendet" behaupten (verlegt oder Daten fehlen)
    out.push({ id: `${slug}:${id}`, slug, home, away, kickoff: new Date(t).toISOString(), state, clock, homeScore: hs, awayScore: as, homeLogo: img(x?.team1?.teamIconUrl), awayLogo: img(x?.team2?.teamIconUrl), ...(finished && extra ? { detail: extra } : {}) });
  }
  return out;
}
export function parseOpenLigaTable(j: unknown): Standing[] {
  const out: Standing[] = [];
  (Array.isArray(j) ? (j as any[]) : []).forEach((e, i) => {
    const team = str(e?.teamName);
    const stats = tableStats({ gp: e?.matches, gf: e?.goals, ga: e?.opponentGoals, pts: e?.points, w: e?.won, d: e?.draw, l: e?.lost });
    if (team && stats) out.push({ team, rank: i + 1, ...stats });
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
