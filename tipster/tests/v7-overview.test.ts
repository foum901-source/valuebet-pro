import { describe, it, expect } from "vitest";
import { periodCompare, weekView, bySport, dailyCheck, homeBaseline } from "../lib/overview";
import type { BRow } from "../lib/bilanz";
const NOW = Date.UTC(2026, 11, 21, 12);
const g = (id: string, daysAgo: number, won: "H" | "D" | "A", lg = "ger.1", ph = 0.5): BRow[] => {
  const k = new Date(NOW - daysAgo * 864e5).toISOString();
  return [["Heimsieg", ph, "H"], ["Unentschieden", (1 - ph) / 2, "D"], ["Auswärtssieg", (1 - ph) / 2, "A"]].map(([s, p, c]) => ({ fixture_id: id, market: "Ergebnis", selection: s as string, model_prob: p as number, status: c === won ? "gewonnen" : "verloren", league: lg, kickoff: k })) as BRow[];
};
describe("Analysen-Einstieg: Kennzahlen aus gespeicherten Auswertungen", () => {
  it("Zeitraumvergleich in Prozentpunkten erst ab 30 Spielen je Zeitraum, mit Zufallshinweis", () => {
    const rows = [...Array.from({ length: 30 }, (_, i) => g(`c${i}`, 5, i < 18 ? "H" : "A")), ...Array.from({ length: 30 }, (_, i) => g(`p${i}`, 40, i < 12 ? "H" : "A"))].flat();
    const c = periodCompare(rows, NOW);
    expect(c.cur).toMatchObject({ games: 30, hits: 18 }); expect(c.prev).toMatchObject({ games: 30, hits: 12 }); expect(c.change).toBe(20); expect(c.noise).toBe(true);
    const small = [...Array.from({ length: 10 }, (_, i) => g(`s${i}`, 5, "H")), ...Array.from({ length: 10 }, (_, i) => g(`t${i}`, 40, "A"))].flat();
    expect(periodCompare(small, NOW).change).toBeNull();
    const clear = [...Array.from({ length: 60 }, (_, i) => g(`x${i}`, 5, i < 54 ? "H" : "A")), ...Array.from({ length: 60 }, (_, i) => g(`y${i}`, 40, i < 12 ? "H" : "A"))].flat();
    expect(periodCompare(clear, NOW).noise).toBe(false);
  });
  it("Vergleich „immer Heimsieg“ aus denselben Spielen", () => {
    const rows = [g("a", 1, "H"), g("b", 1, "A"), g("c", 1, "D"), g("d", 1, "H")].flat();
    expect(homeBaseline(rows)).toEqual({ games: 4, rate: 0.5 });
  });
  it("Zeitraumvergleich alt (ohne Daten im Vorzeitraum)", () => {
    const rows = Array.from({ length: 30 }, (_, i) => g(`c${i}`, 5, "H")).flat();
    expect(periodCompare(rows, NOW).change).toBeNull();
  });
  it("Woche gegen Vorwoche mit sicherstem Fehlgriff", () => {
    const rows = [...g("a", 1, "H", "ger.1", 0.7), ...g("b", 2, "A", "ger.1", 0.8), ...g("c", 9, "H")].flat();
    const w = weekView(rows, NOW);
    expect(w.cur).toMatchObject({ games: 2, hits: 1, misses: 1 }); expect(w.cur.avgProb).toBeCloseTo(0.75, 6); expect(w.cur.worst?.fixture_id).toBe("b");
    expect(w.prev).toMatchObject({ games: 1, hits: 1 });
  });
  it("je Sportart und tägliche Fehlerauswertung", () => {
    const rows = [...g("a", 0, "H"), ...g("n", 0, "A", "nhl"), ...g("b", 1, "A")].flat();
    expect(bySport(rows).map((x) => [x.sport, x.games])).toEqual([["fussball", 2], ["eishockey", 1]]);
    const d = dailyCheck(rows, NOW, 2);
    expect(d.map((x) => [x.games, x.hits])).toEqual([[1, 0], [2, 1]]);
    expect(d[1].brier).toBeGreaterThan(0);
  });
});
