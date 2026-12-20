// ESPN-Provider (inoffizielle, öffentliche Endpunkte). STATUS: Code geschrieben, live NICHT getestet (Testumgebung hat ESPN gesperrt).
export type League = { slug: string; country: string; name: string; cup?: boolean; sport?: string; noModel?: boolean; source?: string };
export const sportPath = (slug: string) => LEAGUES.find((l) => l.slug === slug)?.sport ?? `soccer/${slug}`;
export const LEAGUES: League[] = [
  { slug: "ger.1", country: "Deutschland", name: "Bundesliga" }, { slug: "ger.2", country: "Deutschland", name: "2. Bundesliga" },
  { slug: "esp.1", country: "Spanien", name: "La Liga" }, { slug: "esp.2", country: "Spanien", name: "La Liga 2" },
  { slug: "eng.1", country: "England", name: "Premier League" }, { slug: "eng.2", country: "England", name: "Championship" },
  { slug: "ita.1", country: "Italien", name: "Serie A" }, { slug: "ita.2", country: "Italien", name: "Serie B" },
  { slug: "fra.1", country: "Frankreich", name: "Ligue 1" }, { slug: "fra.2", country: "Frankreich", name: "Ligue 2" },
  { slug: "ned.1", country: "Niederlande", name: "Eredivisie" }, { slug: "por.1", country: "Portugal", name: "Primeira Liga" }, { slug: "tur.1", country: "Türkei", name: "Süper Lig" },
  { slug: "uefa.champions", country: "International", name: "Champions League" }, { slug: "uefa.europa", country: "International", name: "Europa League" },
  { slug: "uefa.europa.conf", country: "International", name: "Conference League" }, { slug: "usa.1", country: "USA", name: "MLS" },
  { slug: "nhl", country: "Eishockey", name: "NHL", sport: "hockey/nhl" }, { slug: "nba", country: "Basketball", name: "NBA", sport: "basketball/nba" },
  { slug: "ger.3", country: "Deutschland", name: "3. Liga", source: "OpenLigaDB" }, { slug: "eng.3", country: "England", name: "League One" }, { slug: "eng.fa", country: "England", name: "FA Cup", cup: true }, { slug: "eng.league_cup", country: "England", name: "League Cup", cup: true },
  { slug: "fifa.world", country: "International", name: "Weltmeisterschaft", cup: true }, { slug: "uefa.euro", country: "International", name: "Europameisterschaft", cup: true }, { slug: "uefa.nations", country: "International", name: "Nations League", cup: true }, { slug: "fifa.friendly", country: "International", name: "Länderspiele (Freundschaft)", cup: true },
  { slug: "ger.dfb_pokal", country: "Deutschland", name: "DFB-Pokal", cup: true }, { slug: "esp.copa_del_rey", country: "Spanien", name: "Copa del Rey", cup: true },
  { slug: "ita.coppa_italia", country: "Italien", name: "Coppa Italia", cup: true }, { slug: "fra.coupe_de_france", country: "Frankreich", name: "Coupe de France", cup: true },
  { slug: "sco.1", country: "Schottland", name: "Premiership" }, { slug: "bel.1", country: "Belgien", name: "Pro League" }, { slug: "aut.1", country: "Österreich", name: "Bundesliga" },
  { slug: "sui.1", country: "Schweiz", name: "Super League" }, { slug: "gre.1", country: "Griechenland", name: "Super League" }, { slug: "den.1", country: "Dänemark", name: "Superliga" },
  { slug: "swe.1", country: "Schweden", name: "Allsvenskan" }, { slug: "nor.1", country: "Norwegen", name: "Eliteserien" }, { slug: "bra.1", country: "Brasilien", name: "Serie A" },
  { slug: "arg.1", country: "Argentinien", name: "Primera División" }, { slug: "mex.1", country: "Mexiko", name: "Liga MX" }, { slug: "conmebol.libertadores", country: "International", name: "Copa Libertadores", cup: true },
];
export type RawMatch = { id: string; slug: string; home: string; away: string; kickoff: string; state: "pre" | "in" | "post"; clock?: string; homeScore?: number; awayScore?: number; homeLogo?: string; awayLogo?: string; homeTop?: Scorer; awayTop?: Scorer };
export type Scorer = { name: string; goals: number };
export type Standing = { team: string; gp: number; gf: number; ga: number; id?: string; rank?: number; pts?: number; w?: number; d?: number; l?: number };
import { isOpenLiga, openLigaDay, openLigaTable } from "./openliga";
import { count, espnScore, tableStats } from "./stats";
const B = process.env.ESPN_BASE ?? "https://site.api.espn.com/apis"; // ESPN_BASE nur für lokale Tests mit tools/mock-espn.mjs
async function getJson(url: string, revalidate: number) {
  const r = await fetch(url, revalidate === 0 ? { cache: "no-store", signal: AbortSignal.timeout(8000) } : { next: { revalidate }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
const ymd = (d: Date) => d.toISOString().slice(0, 10).replaceAll("-", "");
/** Die Tage ab heute (ESPN nimmt nur einzelne Tage an, keinen Bereich). */
export const nextDays = (n = 7) => Array.from({ length: n }, (_, i) => ymd(new Date(Date.now() + i * 86400e3)));
const top = (c: any): Scorer | undefined => {
  const l = Array.isArray(c?.leaders) ? c.leaders.find((x: any) => x?.name === "goals")?.leaders?.[0] : undefined;
  const goals = count(l?.value);
  return l?.athlete?.displayName && goals ? { name: l.athlete.displayName, goals } : undefined;
};
export async function scoreboardDay(slug: string, date: string, revalidate = 600): Promise<RawMatch[]> {
  if (isOpenLiga(slug)) return openLigaDay(slug, date, revalidate);
  const j = await getJson(`${B}/site/v2/sports/${sportPath(slug)}/scoreboard?dates=${date}`, revalidate);
  const out: RawMatch[] = [];
  for (const ev of Array.isArray(j?.events) ? j.events : []) {
    const c = ev?.competitions?.[0];
    if (!Array.isArray(c?.competitors)) continue;
    const h = c.competitors.find((x: any) => x?.homeAway === "home"), a = c.competitors.find((x: any) => x?.homeAway === "away");
    if (!h?.team?.displayName || !a?.team?.displayName) continue;
    const state = ev.status?.type?.state;
    const hasScore = state === "in" || (state === "post" && ev.status.type.completed !== false);
    out.push({ id: `${slug}:${ev.id}`, slug, home: h.team?.displayName, away: a.team?.displayName, kickoff: ev.date,
      state: state === "in" || state === "post" ? state : "pre", clock: ev.status?.displayClock,
      homeScore: hasScore ? espnScore(h.score) : undefined, awayScore: hasScore ? espnScore(a.score) : undefined,
      homeLogo: h.team?.logo, awayLogo: a.team?.logo, homeTop: top(h), awayTop: top(a) });
  }
  return out;
}
export async function standings(slug: string): Promise<Standing[]> {
  if (isOpenLiga(slug)) return openLigaTable(slug);
  const j = await getJson(`${B}/v2/sports/${sportPath(slug)}/standings`, 3600);
  const entries = (Array.isArray(j?.children) ? j.children : []).flatMap((c: any) => c?.standings?.entries ?? []);
  const out: Standing[] = [];
  for (const e of entries) {
    if (!e?.team?.displayName || !Array.isArray(e.stats)) continue;
    const s = (n: string) => e.stats.find((x: any) => x?.name === n)?.value;
    // NBA liefert kein gamesPlayed: Spiele = Siege + Niederlagen (nur wenn beide vorhanden).
    const w = count(s("wins")), l = count(s("losses")), gp = s("gamesPlayed") ?? (sportPath(slug).startsWith("basketball/") && w !== undefined && l !== undefined ? w + l : undefined);
    const stats = tableStats({ gp, gf: s("pointsFor"), ga: s("pointsAgainst"), pts: s("points"), w: s("wins"), d: s("ties"), l: s("losses") });
    if (stats) out.push({ team: e.team.displayName, id: e.team.id ? String(e.team.id) : undefined, rank: count(s("rank")) || undefined, ...stats });
  }
  return out;
}

/** Spiele der nächsten Tage. Einzelne fehlgeschlagene Tage werden übersprungen, nur wenn alle scheitern, gibt es einen Fehler. */
export async function scoreboard(slug: string, days = 7): Promise<RawMatch[]> {
  const res = await Promise.allSettled(nextDays(days).map((d) => scoreboardDay(slug, d)));
  const ok = res.filter((r): r is PromiseFulfilledResult<RawMatch[]> => r.status === "fulfilled");
  if (!ok.length) throw new Error((res[0] as PromiseRejectedResult).reason?.message ?? "nicht erreichbar");
  const seen = new Set<string>();
  return ok.flatMap((r) => r.value).filter((m) => !seen.has(m.id) && !!seen.add(m.id));
}

// ---- News und Aufstellungen -------------------------------------------------
// News-Struktur am 19.12.2026 live über ESPN geprüft (Felder: headline, published, links.web.href, byline).
// Aufstellungs-Struktur (rosters[].roster[].starter/athlete/position/jersey, formation) ist eine ANNAHME und live NICHT geprüft:
// fehlt sie, zeigt die App ehrlich "nicht geliefert" statt etwas zu erfinden.
export type NewsItem = { id: string; headline: string; published: string; url: string; byline?: string; image?: string; teaser?: string };
const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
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
export async function news(slug: string, limit = 12): Promise<NewsItem[]> {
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
export async function lineups(slug: string, eventId: string): Promise<Lineups | null> {
  if (!/^\d{4,12}$/.test(eventId)) return null;
  return parseLineups(await getJson(`${B}/site/v2/sports/${sportPath(slug)}/summary?event=${eventId}`, 300));
}

// Mit Zeitstempel aus demselben Cache-Eintrag: Die angezeigte Abrufzeit ist die echte Zeit des ESPN-Abrufs, nicht die Renderzeit.
import { unstable_cache } from "next/cache";
export const newsStamped = unstable_cache(async (slug: string) => ({ items: parseNews(await getJson(`${B}/site/v2/sports/${sportPath(slug)}/news?limit=12`, 0), 12), fetchedAt: new Date().toISOString() }), ["espn-news-stamped"], { revalidate: 600 });
export const lineupsStamped = unstable_cache(async (slug: string, eventId: string) => ({ data: /^\d{4,12}$/.test(eventId) ? parseLineups(await getJson(`${B}/site/v2/sports/${sportPath(slug)}/summary?event=${eventId}`, 0)) : null, fetchedAt: new Date().toISOString() }), ["espn-lineups-stamped"], { revalidate: 300 });

import { parseSchedule } from "../formh2h";
/** Spielplan einer Mannschaft (diese Saison), mit echter Abrufzeit. Nur Zahlen-IDs werden angefragt. */
export const scheduleStamped = unstable_cache(async (slug: string, teamId: string) => ({ games: /^\d{1,8}$/.test(teamId) ? parseSchedule(await getJson(`${B}/site/v2/sports/${sportPath(slug)}/teams/${teamId}/schedule`, 0)) : [], fetchedAt: new Date().toISOString() }), ["espn-schedule-stamped"], { revalidate: 3600 });

/** Frischer Tagesstand für Live-Abfragen: 10 Sekunden gemerkt und von allen Nutzern geteilt, damit der Anbieter nicht pro Nutzer gefragt wird. */
export const scoreboardDayLive = unstable_cache(async (slug: string, date: string) => ({ matches: await scoreboardDay(slug, date, 0), fetchedAt: new Date().toISOString() }), ["espn-scoreboard-live"], { revalidate: 10 });
