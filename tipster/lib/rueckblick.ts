/** Wochenrückblick aus ausgewerteten Modell-Vorhersagen. Reine Funktionen, keine Quoten. */
import { summarize } from "./metrics";
export type RRow = { fixture_id: string; market: string; selection: string; model_prob: number; status: "gewonnen" | "verloren"; home: string; away: string; league: string; kickoff: string; result_home: number | null; result_away: number | null };
export type Surprise = { fixture_id: string; home: string; away: string; league: string; selection: string; prob: number; score: string };
export type Week = { from: string; to: string; games: number; n: number; erwartet: number | null; tatsaechlich: number | null; brier: number | null; topHits: number; topGames: number; surprise: Surprise | null; ausreichend: boolean };
export const MIN_GAMES = 5;
/** Die 7 Tage bis einschließlich gestern (Berliner Datum), jeweils als JJJJ-MM-TT. */
export function lastWeek(now: Date = new Date()): { from: string; to: string } {
  const d = (n: number) => new Date(now.getTime() - n * 86400e3).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
  return { from: d(7), to: d(1) };
}
const day = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
export function weekSummary(rows: RRow[], range: { from: string; to: string }): Week {
  const inW = rows.filter((r) => Number.isFinite(Date.parse(r.kickoff)) && day(r.kickoff) >= range.from && day(r.kickoff) <= range.to);
  const s = summarize(inW.map((r) => ({ p: Number(r.model_prob), hit: r.status === "gewonnen" })));
  const res = inW.filter((r) => r.market === "Ergebnis"), per = new Map<string, RRow[]>();
  for (const r of res) per.set(r.fixture_id, [...(per.get(r.fixture_id) ?? []), r]);
  let topHits = 0, surprise: Surprise | null = null;
  for (const list of per.values()) {
    const top = list.reduce((a, b) => (Number(b.model_prob) > Number(a.model_prob) ? b : a));
    if (top.status === "gewonnen") topHits++;
    const won = list.filter((r) => r.status === "gewonnen");
    if (won.length === 1 && (!surprise || Number(won[0].model_prob) < surprise.prob) && won[0].result_home != null && won[0].result_away != null)
      surprise = { fixture_id: won[0].fixture_id, home: won[0].home, away: won[0].away, league: won[0].league, selection: won[0].selection, prob: Number(won[0].model_prob), score: `${won[0].result_home}:${won[0].result_away}` };
  }
  return { ...range, games: new Set(inW.map((r) => r.fixture_id)).size, n: s.n, erwartet: s.erwartet, tatsaechlich: s.tatsaechlich, brier: s.brier, topHits, topGames: per.size, surprise, ausreichend: per.size >= MIN_GAMES };
}
