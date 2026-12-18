// ESPN-Provider (inoffizielle, öffentliche Endpunkte). STATUS: Code geschrieben, live NICHT getestet (Testumgebung hat ESPN gesperrt).
export type League = { slug: string; country: string; name: string };
export const LEAGUES: League[] = [
  { slug: "ger.1", country: "Deutschland", name: "Bundesliga" }, { slug: "ger.2", country: "Deutschland", name: "2. Bundesliga" }, { slug: "ger.3", country: "Deutschland", name: "3. Liga" },
  { slug: "esp.1", country: "Spanien", name: "La Liga" }, { slug: "esp.2", country: "Spanien", name: "La Liga 2" },
  { slug: "eng.1", country: "England", name: "Premier League" }, { slug: "eng.2", country: "England", name: "Championship" },
  { slug: "ita.1", country: "Italien", name: "Serie A" }, { slug: "ita.2", country: "Italien", name: "Serie B" },
  { slug: "fra.1", country: "Frankreich", name: "Ligue 1" }, { slug: "fra.2", country: "Frankreich", name: "Ligue 2" },
  { slug: "ned.1", country: "Niederlande", name: "Eredivisie" }, { slug: "por.1", country: "Portugal", name: "Primeira Liga" }, { slug: "tur.1", country: "Türkei", name: "Süper Lig" },
  { slug: "uefa.champions", country: "International", name: "Champions League" }, { slug: "uefa.europa", country: "International", name: "Europa League" },
  { slug: "uefa.europa.conf", country: "International", name: "Conference League" }, { slug: "usa.1", country: "USA", name: "MLS" },
];
export type RawMatch = { id: string; slug: string; home: string; away: string; kickoff: string; state: "pre" | "in" | "post"; clock?: string; homeScore?: number; awayScore?: number };
export type Standing = { team: string; gp: number; gf: number; ga: number };
const B = "https://site.api.espn.com/apis";
async function getJson(url: string, revalidate: number) {
  const r = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
export async function scoreboard(slug: string): Promise<RawMatch[]> {
  const j = await getJson(`${B}/site/v2/sports/soccer/${slug}/scoreboard`, 120);
  const out: RawMatch[] = [];
  for (const ev of j.events ?? []) {
    const c = ev.competitions?.[0];
    const h = c?.competitors?.find((x: any) => x.homeAway === "home"), a = c?.competitors?.find((x: any) => x.homeAway === "away");
    if (!h || !a) continue;
    const state = ev.status?.type?.state;
    out.push({ id: `${slug}:${ev.id}`, slug, home: h.team?.displayName, away: a.team?.displayName, kickoff: ev.date,
      state: state === "in" || state === "post" ? state : "pre", clock: ev.status?.displayClock,
      homeScore: state === "pre" ? undefined : Number(h.score), awayScore: state === "pre" ? undefined : Number(a.score) });
  }
  return out;
}
export async function standings(slug: string): Promise<Standing[]> {
  const j = await getJson(`${B}/v2/sports/soccer/${slug}/standings`, 3600);
  const entries = (j.children ?? []).flatMap((c: any) => c.standings?.entries ?? []);
  return entries.map((e: any) => {
    const s = (n: string) => Number((e.stats ?? []).find((x: any) => x.name === n)?.value);
    return { team: e.team?.displayName, gp: s("gamesPlayed"), gf: s("pointsFor"), ga: s("pointsAgainst") };
  }).filter((x: Standing) => x.team && [x.gp, x.gf, x.ga].every(Number.isFinite) && x.gp > 0);
}
