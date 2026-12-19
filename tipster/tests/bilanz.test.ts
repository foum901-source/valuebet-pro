import { describe, it, expect } from "vitest";
import { streak, byLeague, byMonth, brierCurve, csvCell, toCsv, type BRow } from "../lib/bilanz";
const r = (f: string, p: number, ok: boolean, day: number, league = "L1", market = "Ergebnis"): BRow => ({ fixture_id: f, market, selection: "x", model_prob: p, status: ok ? "gewonnen" : "verloren", league, kickoff: `2026-11-${String(day).padStart(2, "0")}T15:00:00Z` });
describe("Serie", () => {
  it("zählt die wahrscheinlichste Auswahl je Spiel in zeitlicher Reihenfolge", () => {
    const rows = [r("a", .5, true, 1), r("a", .3, false, 1), r("b", .6, true, 2), r("c", .4, false, 3), r("c", .35, true, 3), r("d", .7, true, 4), r("e", .5, true, 5), r("f", .9, true, 6, "L1", "Tore")];
    expect(streak(rows)).toEqual({ current: 2, best: 2, games: 5 });
  });
  it("leer und ohne Zeit", () => { expect(streak([])).toEqual({ current: 0, best: 0, games: 0 }); expect(streak([{ ...r("a", .5, true, 1), kickoff: "x" }]).games).toBe(0); });
});
describe("Gruppen", () => {
  it("pro Wettbewerb und Monat", () => { const rows = [r("a", .5, true, 1, "A"), r("b", .5, false, 2, "B"), { ...r("c", .5, true, 3, "A"), kickoff: "2026-12-03T10:00:00Z" }]; expect(byLeague(rows)[0]).toMatchObject({ league: "A", spiele: 2 }); expect(byMonth(rows).map((x) => x.monat)).toEqual(["2026-11", "2026-12"]); });
});
describe("Verlauf", () => {
  it("leer unter 30 Vorhersagen, danach begrenzt", () => { const mk = (n: number) => Array.from({ length: n }, (_, i) => r(`f${i}`, .5, i % 2 === 0, 1 + (i % 28))); expect(brierCurve(mk(29))).toEqual([]); const c = brierCurve(mk(200)); expect(c.length).toBeGreaterThan(1); expect(c.length).toBeLessThanOrEqual(45); expect(c[0]).toBeCloseTo(.25, 5); });
});
describe("CSV", () => {
  it("schützt vor Formeln und maskiert", () => { expect(csvCell("=1+1")).toBe("'=1+1"); expect(csvCell('a"b;c')).toBe('"a""b;c"'); expect(csvCell(null)).toBe(""); });
  it("hat Kopfzeile und eine Zeile je Vorhersage", () => { const c = toCsv([{ ...r("a", .5, true, 1), home: "H", away: "=A" }]); expect(c.split("\r\n").filter(Boolean).length).toBe(2); expect(c).toContain("'=A"); });
});
