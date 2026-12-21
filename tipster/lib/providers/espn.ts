// ESPN-Provider (inoffizielle, öffentliche Endpunkte). STATUS: Die Tagesliste (Scoreboard) wurde am 19./20.12.2026 an echten Antworten geprüft (Fußball, NBA, NHL; siehe espnParse.ts).
// Aufstellungen und Spielplan sind weiterhin nur als Annahme umgesetzt. Die Testumgebung erreicht ESPN nicht direkt; lokale Tests laufen gegen tools/mock-espn.mjs.
import { LEAGUES, type League } from "../leagues";
export { LEAGUES, type League };
export const sportPath = (slug: string) => LEAGUES.find((l) => l.slug === slug)?.sport ?? `soccer/${slug}`;
import { parseEvents, parseLines, parseStats, parseStatus, parseText, type MatchEvent, type TeamStat } from "./espnParse";
export type { MatchEvent, TeamStat };
/** Die Felder ab homeId sind Zusatzangaben der Tagesliste. Fehlen sie in der Quelle, bleiben sie undefined. */
export type RawMatch = { id: string; slug: string; home: string; away: string; kickoff: string; state: "pre" | "in" | "post"; clock?: string; /** Zeit des tatsächlichen Abrufs bei der Quelle. Fehlt sie, ist das Alter des Stands unbekannt. */ asOf?: string; /** Die Quelle meldet das Spiel ausdrücklich als abgeschlossen (true) oder nicht (false). */ done?: boolean; homeScore?: number; awayScore?: number; homeLogo?: string; awayLogo?: string; homeTop?: Scorer; awayTop?: Scorer;
  /** Einzelsportarten (MMA, Tennis): siehe espnSolo.ts */
  sub?: string; won?: "home" | "away" | null; result?: string; timeUnknown?: boolean; kind?: "kampf" | "tennis"; /** Kampfabend ohne einzelne Kämpfe: Titel und Hauptkampf statt zweier Seiten */ solo?: boolean; homeRecord?: string; awayRecord?: string; homeFlag?: string; awayFlag?: string;
  homeId?: string; awayId?: string; period?: number; sname?: string; detail?: string; neutral?: boolean; venue?: string; lines?: { home: number[]; away: number[] }; events?: MatchEvent[]; stats?: TeamStat[] };
export type Scorer = { name: string; goals: number };
export type Standing = { team: string; gp: number; gf: number; ga: number; id?: string; logo?: string; rank?: number; pts?: number; w?: number; d?: number; l?: number };
import { isOpenLiga, openLigaDay, openLigaTable } from "./openliga";
import { parseFightDay, parseTennisDay, parseRankings, type RankRow } from "./espnSolo";
import { isTsdb, tsdbDay } from "./tsdb";
import { count, espnScore, tableStats } from "./stats";
const B = process.env.ESPN_BASE ?? "https://site.api.espn.com/apis"; // ESPN_BASE nur für lokale Tests mit tools/mock-espn.mjs
async function getJson(url: string, revalidate: number) {
  const r = await fetch(url, revalidate === 0 ? { cache: "no-store", signal: AbortSignal.timeout(8000) } : { next: { revalidate }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
const ymd = (d: Date) => d.toISOString().slice(0, 10).replaceAll("-", "");
/** Die Tage ab heute (ESPN nimmt nur einzelne Tage an, keinen Bereich). */
export const nextDays = (n = 7, from = 0) => Array.from({ length: n }, (_, i) => ymd(new Date(Date.now() + (i + from) * 86400e3)));
const top = (c: any): Scorer | undefined => {
  const l = Array.isArray(c?.leaders) ? c.leaders.find((x: any) => x?.name === "goals")?.leaders?.[0] : undefined;
  const goals = count(l?.value);
  return l?.athlete?.displayName && goals ? { name: l.athlete.displayName, goals } : undefined;
};
export async function scoreboardDay(slug: string, date: string, revalidate = 600): Promise<RawMatch[]> {
  if (isOpenLiga(slug)) return openLigaDay(slug, date, revalidate);
  if (isTsdb(slug)) return tsdbDay(slug, date);
  const j = await getJson(`${B}/site/v2/sports/${sportPath(slug)}/scoreboard?dates=${date}`, revalidate);
  if (sportPath(slug).startsWith("mma/")) return parseFightDay(j, slug);
  if (sportPath(slug).startsWith("tennis/")) return parseTennisDay(j, slug);
  const out: RawMatch[] = [], sp = sportPath(slug), kind = sp.startsWith("basketball") ? "basketball" : sp.startsWith("hockey") ? "hockey" : "soccer";
  for (const ev of Array.isArray(j?.events) ? j.events : []) {
    const c = ev?.competitions?.[0];
    if (!Array.isArray(c?.competitors)) continue;
    const h = c.competitors.find((x: any) => x?.homeAway === "home"), a = c.competitors.find((x: any) => x?.homeAway === "away");
    if (!h?.team?.displayName || !a?.team?.displayName) continue;
    const state = ev.status?.type?.state;
    const hasScore = state === "in" || (state === "post" && ev.status.type.completed !== false);
    const homeId = h.team?.id != null ? String(h.team.id) : undefined, awayId = a.team?.id != null ? String(a.team.id) : undefined;
    const lh = hasScore ? parseLines(h) : undefined, la = hasScore ? parseLines(a) : undefined, events = hasScore && kind === "soccer" ? parseEvents(c, homeId, awayId) : [], stats = hasScore ? parseStats(h, a, kind) : [];
    out.push({ id: `${slug}:${ev.id}`, slug, home: h.team?.displayName, away: a.team?.displayName, kickoff: ev.date,
      state: state === "in" || state === "post" ? state : "pre", clock: ev.status?.displayClock,
      homeScore: hasScore ? espnScore(h.score) : undefined, awayScore: hasScore ? espnScore(a.score) : undefined,
      homeLogo: safeImage(h.team?.logo) || undefined, awayLogo: safeImage(a.team?.logo) || undefined, homeTop: top(h), awayTop: top(a),
      homeId, awayId, ...parseStatus(ev), neutral: c.neutralSite === true ? true : undefined, venue: parseText(c.venue?.fullName, 60) || undefined,
      lines: lh && la && lh.length === la.length ? { home: lh, away: la } : undefined, events: events.length ? events : undefined, stats: stats.length ? stats : undefined });
  }
  return out;
}
export async function standings(slug: string): Promise<Standing[]> {
  if (isOpenLiga(slug)) return openLigaTable(slug);
  if (isTsdb(slug)) return [];
  const j = await getJson(`${B}/v2/sports/${sportPath(slug)}/standings`, 3600);
  const entries = (Array.isArray(j?.children) ? j.children : []).flatMap((c: any) => c?.standings?.entries ?? []);
  const out: Standing[] = [];
  for (const e of entries) {
    if (!e?.team?.displayName || !Array.isArray(e.stats)) continue;
    const s = (n: string) => e.stats.find((x: any) => x?.name === n)?.value;
    // NBA liefert kein gamesPlayed: Spiele = Siege + Niederlagen (nur wenn beide vorhanden).
    const w = count(s("wins")), l = count(s("losses")), gp = s("gamesPlayed") ?? (sportPath(slug).startsWith("basketball/") && w !== undefined && l !== undefined ? w + l : undefined);
    const stats = tableStats({ gp, gf: s("pointsFor"), ga: s("pointsAgainst"), pts: s("points"), w: s("wins"), d: s("ties"), l: s("losses") });
    if (stats) out.push({ team: e.team.displayName, id: e.team.id ? String(e.team.id) : undefined, logo: safeImage(e.team.logos?.[0]?.href) || undefined, rank: count(s("rank")) || undefined, ...stats });
  }
  return out;
}

/** Spiele mehrerer Tage mit der echten Abrufzeit je Spiel (asOf). Einzelne fehlgeschlagene Tage werden übersprungen und gezählt; nur wenn alle scheitern, gibt es einen Fehler. */
export async function scoreboardRange(slug: string, days = 7, from = 0): Promise<{ matches: RawMatch[]; failedDays: number }> {
  const res = await Promise.allSettled(nextDays(days, from).map((d) => scoreboardDayStamped(slug, d)));
  const ok = res.filter((r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof scoreboardDayStamped>>> => r.status === "fulfilled");
  if (!ok.length) throw new Error((res[0] as PromiseRejectedResult).reason?.message ?? "nicht erreichbar");
  const seen = new Set<string>();
  return { matches: ok.flatMap((r) => r.value.matches.map((m) => ({ ...m, asOf: m.asOf ?? r.value.fetchedAt }))).filter((m) => !seen.has(m.id) && !!seen.add(m.id)), failedDays: res.length - ok.length };
}
/** Wie scoreboardRange, ohne die Zahl der ausgefallenen Tage. */
export async function scoreboard(slug: string, days = 7, from = 0): Promise<RawMatch[]> { return (await scoreboardRange(slug, days, from)).matches; }

// ---- News und Aufstellungen -------------------------------------------------
// News-Struktur am 19.12.2026 live über ESPN geprüft (Felder: headline, published, links.web.href, byline).
// Aufstellungs-Struktur (rosters[].roster[].starter/athlete/position/jersey, formation) ist eine ANNAHME und live NICHT geprüft:
// fehlt sie, zeigt die App ehrlich "nicht geliefert" statt etwas zu erfinden.
export type NewsItem = { id: string; headline: string; published: string; url: string; byline?: string; image?: string; teaser?: string };
/** Wie bei den deutschen Feeds: Auszeichnung und Steuerzeichen raus, Leerraum zusammenziehen, kürzen. Der Text bleibt sonst, wie ESPN ihn liefert. */
const clean = (s: unknown, max: number) => (typeof s === "string" ? s.slice(0, 6000).replace(/<[^>]*>/g, " ").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
/** Nur https-Links auf espn.com (die Quelle ist nicht vertrauenswuerdig; keine fremden oder werblichen Ziele). */
export const safeUrl = (u: unknown): string => { try { const x = new URL(String(u)); return x.protocol === "https:" && (x.hostname === "espn.com" || x.hostname.endsWith(".espn.com")) ? x.toString() : ""; } catch { return ""; } };
/** Nur https-Bilder von ESPN-Servern (espncdn.com, espnmedia-cdn.akamaized.net). */
export const safeImage = (u: unknown): string => { try { const x = new URL(String(u)); return x.protocol === "https:" && (x.hostname === "espncdn.com" || x.hostname.endsWith(".espncdn.com") || x.hostname === "espnmedia-cdn.akamaized.net") ? x.toString() : ""; } catch { return ""; } };
/** Überschrift, Zeit, Quelle, Link, Titelbild und der kurze Auszug, den ESPN selbst mitliefert (keine Artikeltexte, keine eigene KI-Zusammenfassung). Ungültige Einträge werden verworfen. */
export function parseNews(j: any, limit = 12): NewsItem[] {
  const out: NewsItem[] = [], seen = new Set<string>();
  for (const a of Array.isArray(j?.articles) ? j.articles : []) {
    const headline = clean(a?.headline, 200), url = safeUrl(a?.links?.web?.href), t = Date.parse(a?.published);
    if (!headline || !url || !Number.isFinite(t) || a?.premium === true) continue;
    const id = String(a?.id ?? url); if (seen.has(id)) continue; seen.add(id);
    out.push({ id, headline, published: new Date(t).toISOString(), url, byline: clean(a?.byline, 60) || undefined, image: safeImage(a?.images?.[0]?.url) || undefined, teaser: clean(a?.description, 240) || undefined });
    if (out.length >= limit) break;
  }
  return out.sort((x, y) => y.published.localeCompare(x.published));
}
/** Tennis-Weltrangliste (Top 100), 12 Stunden zwischengespeichert. fetchedAt ist die echte Abrufzeit. */
export const tennisRanking = unstable_cache(async (slug: "atp" | "wta") => ({ rows: parseRankings(await getJson(`${B}/site/v2/sports/tennis/${slug}/rankings`, 0)), fetchedAt: new Date().toISOString() }), ["espn-tennis-ranking"], { revalidate: 12 * 3600 });
export type { RankRow };
export async function news(slug: string, limit = 12): Promise<NewsItem[]> {
  if (isOpenLiga(slug) || isTsdb(slug)) return []; // OpenLigaDB- und TheSportsDB-Wettbewerbe gibt es bei ESPN nicht
  return parseNews(await getJson(`${B}/site/v2/sports/${sportPath(slug)}/news?limit=${Math.min(limit, 25)}`, 600), limit);
}
export type LineupPlayer = { name: string; pos?: string; no?: string };
export type LineupSide = { formation?: string; starters: LineupPlayer[]; bench: LineupPlayer[] };
export type Lineups = { home?: LineupSide; away?: LineupSide };
/** Gibt null zurück, wenn die Quelle (noch) keine Startelf liefert. */
export function parseLineups(j: any): Lineups | null {
  const out: Lineups = {};
  for (const r of Array.isArray(j?.rosters) ? j.rosters : []) {
    const side = r?.homeAway === "home" ? "home" : r?.homeAway === "away" ? "away" : null;
    if (!side || !Array.isArray(r?.roster)) continue;
    const pl = (p: any): LineupPlayer | null => { const name = clean(p?.athlete?.displayName, 60); return name ? { name, pos: clean(p?.position?.abbreviation, 6) || undefined, no: clean(String(p?.jersey ?? ""), 3) || undefined } : null; };
    const starters = r.roster.filter((p: any) => p?.starter === true).map(pl).filter(Boolean) as LineupPlayer[];
    const bench = r.roster.filter((p: any) => p?.starter === false).map(pl).filter(Boolean) as LineupPlayer[];
    if (starters.length >= 9) out[side] = { formation: clean(r?.formation, 12) || undefined, starters, bench };
  }
  return out.home || out.away ? out : null;
}
/** Aufstellungen gibt es nur für Mannschaftssportarten bei ESPN. */
const noLineups = (slug: string) => isOpenLiga(slug) || isTsdb(slug) || /^(mma|tennis)\//.test(sportPath(slug));
export async function lineups(slug: string, eventId: string): Promise<Lineups | null> {
  if (!/^\d{4,12}$/.test(eventId)) return null;
  if (noLineups(slug)) return null;
  return parseLineups(await getJson(`${B}/site/v2/sports/${sportPath(slug)}/summary?event=${eventId}`, 300));
}

// Mit Zeitstempel aus demselben Cache-Eintrag: Die angezeigte Abrufzeit ist die echte Zeit des ESPN-Abrufs, nicht die Renderzeit.
import { unstable_cache } from "next/cache";
export const newsStamped = unstable_cache(async (slug: string) => ({ items: parseNews(await getJson(`${B}/site/v2/sports/${sportPath(slug)}/news?limit=12`, 0), 12), fetchedAt: new Date().toISOString() }), ["espn-news-stamped"], { revalidate: 600 });
export const lineupsStamped = unstable_cache(async (slug: string, eventId: string) => ({ data: /^\d{4,12}$/.test(eventId) && !noLineups(slug) ? parseLineups(await getJson(`${B}/site/v2/sports/${sportPath(slug)}/summary?event=${eventId}`, 0)) : null, fetchedAt: new Date().toISOString() }), ["espn-lineups-stamped"], { revalidate: 300 });

import { parseSchedule } from "../formh2h";
/** Spielplan einer Mannschaft (diese Saison), mit echter Abrufzeit. Nur Zahlen-IDs werden angefragt. */
export const scheduleStamped = unstable_cache(async (slug: string, teamId: string) => ({ games: /^\d{1,8}$/.test(teamId) ? parseSchedule(await getJson(`${B}/site/v2/sports/${sportPath(slug)}/teams/${teamId}/schedule`, 0)) : [], fetchedAt: new Date().toISOString() }), ["espn-schedule-stamped"], { revalidate: 3600 });

/** Tagesstand mit echter Abrufzeit, 10 Minuten zwischengespeichert. Wird ein älterer Stand ausgeliefert (zum Beispiel nach langer Pause ohne Besucher),
 *  bleibt fetchedAt die Zeit des tatsächlichen Abrufs. So kann die Oberfläche das wahre Alter zeigen und nichts als frisch ausgeben, was es nicht ist. */
export const scoreboardDayStamped = unstable_cache(async (slug: string, date: string) => ({ matches: await scoreboardDay(slug, date, 0), fetchedAt: new Date().toISOString() }), ["espn-scoreboard-day"], { revalidate: 600 });
/** Frischer Tagesstand für Live-Abfragen: 10 Sekunden gemerkt und von allen Nutzern geteilt, damit der Anbieter nicht pro Nutzer gefragt wird. */
export const scoreboardDayLive = unstable_cache(async (slug: string, date: string) => ({ matches: await scoreboardDay(slug, date, 0), fetchedAt: new Date().toISOString() }), ["espn-scoreboard-live"], { revalidate: 10 });
