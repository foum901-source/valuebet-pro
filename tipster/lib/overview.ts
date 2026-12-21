// Analysen-Einstieg (V7): Kennzahlen aus gespeicherten, ausgewerteten Vorhersagen. Reine Funktionen, getestet in tests/v7-overview.test.ts.
// Trefferquote zählt je Spiel den Ausgang, den das Modell für am wahrscheinlichsten hielt (wie die Modellgüte).
import type { BRow } from "./bilanz";
import { hitRate } from "./guete";
import { MIN_N, wilson } from "./metrics";
import { sportOfSlug } from "./ev";
import type { SportKey } from "./sport";
const dayMs = 864e5;
const inRange = (r: BRow, from: number, to: number) => { const t = Date.parse(r.kickoff); return t >= from && t < to; };
/** Trefferquote im aktuellen Zeitraum gegen den Zeitraum davor (gleich lang). change in Prozentpunkten, null unter MIN_N Spielen in einem der beiden.
 * noise: die 95-%-Intervalle (Wilson) überlappen, der Unterschied ist also mit Zufall vereinbar. */
export function periodCompare(rows: BRow[], nowMs: number, days = 30, minGames = MIN_N) {
  const cur = hitRate(rows.filter((r) => inRange(r, nowMs - days * dayMs, nowMs))), prev = hitRate(rows.filter((r) => inRange(r, nowMs - 2 * days * dayMs, nowMs - days * dayMs)));
  const change = cur.rate !== null && prev.rate !== null && cur.games >= minGames && prev.games >= minGames ? Math.round((cur.rate - prev.rate) * 1000) / 10 : null;
  const a = wilson(cur.hits, cur.games), b = wilson(prev.hits, prev.games);
  const noise = !!a && !!b && a[0] <= b[1] && b[0] <= a[1];
  return { cur, prev, change, days, noise };
}
/** Einfacher Sportvergleich statt Raten: Wie oft hätte „immer Heimsieg“ bei denselben Spielen getroffen (nur Spiele mit Heimsieg-Auswahl). */
export function homeBaseline(rows: BRow[]): { games: number; rate: number | null } {
  const games = new Set(hitRateFixtures(rows)); let n = 0, k = 0;
  for (const r of rows) if (r.market === "Ergebnis" && r.selection === "Heimsieg" && games.has(r.fixture_id)) { n++; if (r.status === "gewonnen") k++; }
  return { games: n, rate: n ? k / n : null };
}
const hitRateFixtures = (rows: BRow[]) => rows.filter((r) => r.market === "Ergebnis").map((r) => r.fixture_id);
/** Zeitpunkt der letzten Auswertung (größtes settled_at), für „Stand der Auswertung“. */
export const lastSettled = (rows: BRow[]): string | null => rows.reduce<string | null>((m, r) => (r.settled_at && (!m || r.settled_at > m) ? r.settled_at : m), null);
/** Woche (7 Tage bis jetzt) gegen Vorwoche: Spiele, richtig, falsch, mittlere Wahrscheinlichkeit des Favoriten, größte Abweichung (sicherster Fehlgriff). */
export function weekView(rows: BRow[], nowMs: number) {
  const pick = (from: number, to: number) => {
    const per = new Map<string, BRow>();
    for (const r of rows) if (r.market === "Ergebnis" && inRange(r, from, to)) { const c = per.get(r.fixture_id); if (!c || Number(r.model_prob) > Number(c.model_prob)) per.set(r.fixture_id, r); }
    const top = [...per.values()], hits = top.filter((r) => r.status === "gewonnen").length;
    const avg = top.length ? top.reduce((a, r) => a + Number(r.model_prob), 0) / top.length : null;
    const worst = top.filter((r) => r.status === "verloren").sort((a, b) => Number(b.model_prob) - Number(a.model_prob))[0] ?? null;
    return { games: top.length, hits, misses: top.length - hits, rate: top.length ? hits / top.length : null, avgProb: avg, worst };
  };
  return { cur: pick(nowMs - 7 * dayMs, nowMs), prev: pick(nowMs - 14 * dayMs, nowMs - 7 * dayMs) };
}
/** Leistung je Sportart (nur Sportarten mit ausgewerteten Spielen). */
export function bySport(rows: BRow[]): { sport: SportKey; games: number; rate: number | null }[] {
  const m = new Map<SportKey, BRow[]>();
  for (const r of rows) { const s = sportOfSlug(r.league); m.set(s, [...(m.get(s) ?? []), r]); }
  return [...m.entries()].map(([sport, rs]) => { const h = hitRate(rs); return { sport, games: h.games, rate: h.rate }; }).filter((x) => x.games > 0).sort((a, b) => b.games - a.games);
}
/** Tägliche Fehlerauswertung (Modellüberwachung): je Spieltag Spiele, Treffer und Brier-Score aller Ergebnis-Vorhersagen. */
export function dailyCheck(rows: BRow[], nowMs: number, days = 7) {
  const out: { day: string; games: number; hits: number; brier: number | null }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(nowMs - i * dayMs).toISOString().slice(0, 10), rs = rows.filter((r) => r.kickoff.slice(0, 10) === d), h = hitRate(rs);
    const er = rs.filter((r) => r.market === "Ergebnis");
    out.push({ day: d, games: h.games, hits: h.hits, brier: er.length ? er.reduce((a, r) => a + (Number(r.model_prob) - (r.status === "gewonnen" ? 1 : 0)) ** 2, 0) / er.length : null });
  }
  return out;
}
