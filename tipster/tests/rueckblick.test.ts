import { describe, it, expect } from "vitest";
import { weekSummary, lastWeek, type RRow } from "../lib/rueckblick";
const r = (f: string, sel: string, p: number, ok: boolean, d: string, rh = 1, ra = 0): RRow => ({ fixture_id: f, market: "Ergebnis", selection: sel, model_prob: p, status: ok ? "gewonnen" : "verloren", home: "H" + f, away: "A" + f, league: "L", kickoff: `${d}T15:00:00Z`, result_home: rh, result_away: ra });
describe("Wochenrückblick", () => {
  const range = { from: "2026-12-12", to: "2026-12-18" };
  it("Zeitraum sind die 7 Tage bis gestern", () => { expect(lastWeek(new Date("2026-12-19T12:00:00Z"))).toEqual(range); });
  it("zählt Treffer der wahrscheinlichsten Auswahl und findet die größte Überraschung", () => {
    const rows = [r("a", "Heimsieg", .6, true, "2026-12-13"), r("a", "Auswärtssieg", .2, false, "2026-12-13"), r("b", "Heimsieg", .55, false, "2026-12-14"), r("b", "Auswärtssieg", .15, true, "2026-12-14", 0, 2), r("x", "Heimsieg", .9, true, "2026-12-01")];
    const w = weekSummary(rows, range);
    expect(w.topGames).toBe(2); expect(w.topHits).toBe(1); expect(w.surprise).toMatchObject({ fixture_id: "b", selection: "Auswärtssieg", score: "0:2" }); expect(w.ausreichend).toBe(false); expect(w.games).toBe(2);
  });
  it("leere Woche", () => { const w = weekSummary([], range); expect(w.n).toBe(0); expect(w.surprise).toBeNull(); expect(w.brier).toBeNull(); });
});
