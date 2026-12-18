import { LEAGUES, scoreboard, scoreboardDay, standings, RawMatch } from "./providers/espn";
import { scoreMatrix, markets, lambdas } from "./engine/poisson";
import { fairOdds, combo } from "./engine/odds";
export { LEAGUES };
export type Pick = { id: string; matchId: string; market: string; pick: string; prob: number; fair: number };
export type Scorer = { team: "home" | "away"; name: string; goals: number; p: number };
export type Model = { quality: "gut" | "mittel" | "niedrig"; sample: number; lh: number; la: number; picks: Pick[]; scorers: Scorer[] };
export type Match = RawMatch & { league: string; country: string; model?: Model };
export type Today = { matches: Match[]; errors: string[]; updatedAt: string };

function build(m: RawMatch, st: Awaited<ReturnType<typeof standings>>): Model | undefined {
  const h = st.find((x) => x.team === m.home), a = st.find((x) => x.team === m.away);
  if (!h || !a) return undefined;
  const avg = st.reduce((s, x) => s + x.gf, 0) / st.reduce((s, x) => s + x.gp, 0);
  if (!(avg > 0)) return undefined;
  const l = lambdas(h, a, avg), mk = markets(scoreMatrix(l.lh, l.la));
  const P = (market: string, pick: string, prob: number): Pick => ({ id: `${m.id}|${market}|${pick}`, matchId: m.id, market, pick, prob, fair: fairOdds(prob) });
  const picks = [P("Ergebnis", "Heimsieg", mk["1X2"].home), P("Ergebnis", "Unentschieden", mk["1X2"].draw), P("Ergebnis", "Auswärtssieg", mk["1X2"].away),
    P("Tore", "Über 2,5", mk.overUnder[2.5].over), P("Tore", "Unter 2,5", mk.overUnder[2.5].under),
    P("Beide treffen", "Ja", mk.btts.yes), P("Beide treffen", "Nein", mk.btts.no), P("Doppelte Chance", "1X", mk.doubleChance["1X"]), P("Doppelte Chance", "X2", mk.doubleChance.X2)];
  const soccer = !LEAGUES.find((x) => x.slug === m.slug)?.sport;
  const shown = soccer ? picks : picks.filter((x) => x.market === "Ergebnis");
  // Torjäger-Schätzung: Anteil des Spielers an den Teamtoren dieser Saison mal erwartete Teamtore. Ignoriert Einsatzzeit, Elfmeter und Aufstellung.
  const scorers: Scorer[] = [];
  if (m.homeTop && h.gf > 0) scorers.push({ team: "home", name: m.homeTop.name, goals: m.homeTop.goals, p: 1 - Math.exp(-l.lh * Math.min(0.6, m.homeTop.goals / h.gf)) });
  if (m.awayTop && a.gf > 0) scorers.push({ team: "away", name: m.awayTop.name, goals: m.awayTop.goals, p: 1 - Math.exp(-l.la * Math.min(0.6, m.awayTop.goals / a.gf)) });
  return { quality: l.quality, sample: l.sample, lh: l.lh, la: l.la, picks: shown, scorers: soccer ? scorers : [] };
}
/** Alle Spiele der nächsten Tage mit Modellrechnung. Fehlende Quellen werden gemeldet, nichts wird erfunden. */
export async function getToday(): Promise<Today> {
  const errors: string[] = [], matches: Match[] = [];
  await Promise.all(LEAGUES.map(async (lg) => {
    try {
      const ms = await scoreboard(lg.slug);
      if (!ms.length) return;
      const st = lg.cup || lg.noModel ? [] : await standings(lg.slug).catch(() => { errors.push(`${lg.name}: Tabelle nicht verfügbar`); return []; });
      ms.forEach((m) => matches.push({ ...m, league: lg.name, country: lg.country, model: build(m, st) }));
    } catch (e) { errors.push(`${lg.name}: ${(e as Error).message}`); }
  }));
  matches.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  return { matches, errors, updatedAt: new Date().toISOString() };
}
const q = { gut: 3, mittel: 2, niedrig: 1 } as const;
/** Wahrscheinlichste Märkte (nur Spiele mit mindestens mittlerer Datenqualität, noch nicht beendet). */
export function topPicks(ms: Match[], k = 5): (Pick & { m: Match; quality: Model["quality"] })[] {
  return ms.filter((m) => m.state === "pre" && m.model && q[m.model.quality] >= 2)
    .flatMap((m) => m.model!.picks.map((p) => ({ ...p, m, quality: m.model!.quality })))
    .filter((p) => p.market !== "Doppelte Chance" && p.prob >= 0.55 && p.prob < 0.9).sort((a, b) => b.prob - a.prob)
    .filter((p, i, arr) => arr.findIndex((x) => x.matchId === p.matchId) === i).slice(0, k);
}
export function topCombos(picks: ReturnType<typeof topPicks>, size = 3, k = 3) {
  const out = [];
  for (let s = 0; s + size <= picks.length && out.length < k; s++) {
    const legs = picks.slice(s, s + size);
    out.push({ legs, ...combo(legs.map((l) => ({ p: l.prob, odds: l.fair }))) });
  }
  return out;
}
export const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });

/** Eine Liga über bis zu 30 Tage (ein Abruf pro Tag, 10 Minuten zwischengespeichert). */
export async function getLeague(slug: string, days = 14): Promise<{ matches: Match[]; error?: string; updatedAt: string }> {
  const lg = LEAGUES.find((l) => l.slug === slug);
  if (!lg) return { matches: [], error: "Liga unbekannt", updatedAt: new Date().toISOString() };
  try {
    const ms = await scoreboard(slug, days);
    const st = lg.cup || lg.noModel ? [] : await standings(slug).catch(() => []);
    const matches = ms.map((m) => ({ ...m, league: lg.name, country: lg.country, model: build(m, st) })).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
    return { matches, updatedAt: new Date().toISOString() };
  } catch (e) { return { matches: [], error: (e as Error).message, updatedAt: new Date().toISOString() }; }
}

/** Alle Ligen an einem einzelnen Tag (YYYYMMDD). Ein Abruf pro Liga, 10 Minuten zwischengespeichert. */
export async function getDay(date: string): Promise<Today> {
  const errors: string[] = [], matches: Match[] = [];
  await Promise.all(LEAGUES.map(async (lg) => {
    try {
      const ms = await scoreboardDay(lg.slug, date);
      if (!ms.length) return;
      const st = lg.cup || lg.noModel ? [] : await standings(lg.slug).catch(() => []);
      ms.forEach((m) => matches.push({ ...m, league: lg.name, country: lg.country, model: build(m, st) }));
    } catch (e) { errors.push(`${lg.name}: ${(e as Error).message}`); }
  }));
  matches.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  return { matches, errors, updatedAt: new Date().toISOString() };
}
