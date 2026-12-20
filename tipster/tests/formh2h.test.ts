import { describe, it, expect } from "vitest";
import { parseSchedule, formOf, h2hOf, totalGoalDist, strength, toShortCode, fromShortCode } from "../lib/formh2h";
const ev = (id: string, date: string, h: [string, string, any], a: [string, string, any], state = "post") => ({ id, date, competitions: [{ status: { type: { state, completed: state === "post" } }, competitors: [{ homeAway: "home", team: { id: h[0], displayName: h[1] }, score: h[2] }, { homeAway: "away", team: { id: a[0], displayName: a[1] }, score: a[2] }] }] });
const j = { events: [
  ev("3", "2026-11-10T19:30Z", ["1", "A", { value: 1, displayValue: "1" }], ["2", "B", { value: 1, displayValue: "1" }]),
  ev("1", "2026-09-01T19:30Z", ["1", "A", { value: 3, displayValue: "3" }], ["9", "C", { value: 0, displayValue: "0" }]),
  ev("2", "2026-10-01T19:30Z", ["2", "B", { value: 2, displayValue: "2" }], ["1", "A", { value: 0, displayValue: "0" }]),
  ev("4", "2027-01-10T19:30Z", ["1", "A", {}], ["2", "B", {}], "pre"),
  ev("5", "kaputt", ["1", "A", { value: 1 }], ["2", "B", { value: 1 }]),
  ev("1", "2026-09-01T19:30Z", ["1", "A", { value: 3 }], ["9", "C", { value: 0 }]),
] };
describe("Spielplan", () => {
  const g = parseSchedule(j);
  it("überspringt lückenhafte ESPN-Ergebnisse in Form und Direktvergleich", () => {
    const game = (id: string, score: unknown) => ev(id, "2026-11-10T19:30Z", ["1", "A", score], ["2", "B", { value: 0 }]);
    const invalid = [null, undefined, "", "  ", false, [], [0], {}, -1, 1.5, "1e2", { value: "" }, { displayValue: null }];
    const events = invalid.map((score, i) => game(String(i + 1), score));
    const games = parseSchedule({ events: [...events, game("50", "0"), game("51", { displayValue: "112" })] });
    expect(games.map((x) => x.hs)).toEqual([0, 112]);
    expect(formOf(games, "1").map((x) => x.res)).toEqual(["U", "S"]);
    expect(h2hOf(games, "1", "2").d).toBe(1);
  });
  it("nur beendete, gültige, einmalige Spiele, nach Datum sortiert", () => { expect(g.map((x) => x.id)).toEqual(["1", "2", "3"]); expect(parseSchedule(null)).toEqual([]); expect(parseSchedule({ events: "x" })).toEqual([]); });
  it("Form aus Sicht des Teams", () => { expect(formOf(g, "1").map((x) => x.res)).toEqual(["S", "N", "U"]); expect(formOf(g, "1", 2).map((x) => x.opp)).toEqual(["B", "B"]); expect(formOf(g, "7")).toEqual([]); });
  it("Direktvergleich zählt aus Sicht von A", () => { const h = h2hOf(g, "1", "2"); expect(h.games.map((x) => x.id)).toEqual(["3", "2"]); expect([h.a, h.d, h.b]).toEqual([0, 1, 1]); });
});
describe("Torverteilung und Stärke", () => {
  it("summiert auf 1 und fasst 4+ zusammen", () => { const d = totalGoalDist([[0.1, 0.2, 0.1], [0.2, 0.2, 0.1], [0.05, 0.03, 0.02]]); expect(d.reduce((x, y) => x + y, 0)).toBeCloseTo(1, 10); expect(d[4]).toBeCloseTo(0.02, 10); });
  it("Stärke bezogen auf Ligaschnitt, ungültig ergibt null", () => { expect(strength({ gp: 10, gf: 20, ga: 10 }, 1)?.attack).toBe(2); expect(strength({ gp: 0, gf: 0, ga: 0 }, 1)).toBeNull(); expect(strength({ gp: 5, gf: 5, ga: 5 }, 0)).toBeNull(); });
});
describe("Kurzcode", () => {
  it("ist umkehrbar", () => { const c = toShortCode("ger.1:401884718")!; expect(c).toMatch(/^ger\.1_[a-z0-9]+$/); expect(fromShortCode(c)).toBe("ger.1:401884718"); });
  it("lehnt Ungültiges ab", () => { expect(toShortCode("x")).toBeNull(); expect(fromShortCode("../etc")).toBeNull(); expect(fromShortCode("ger.1_")).toBeNull(); expect(fromShortCode("ger.1_zzzzzzzzzzz")).toBeNull(); });
});
