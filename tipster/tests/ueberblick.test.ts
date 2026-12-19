import { describe, it, expect } from "vitest";
import { ueberblick, ueberblickOffen } from "../lib/ueberblick";
const m = (id: string, p: number, state = "pre", q = "gut") => ({ id, home: "H" + id, away: "A", league: "L" + (id < "c" ? 1 : 2), kickoff: "x", state, model: { quality: q, picks: [{ market: "Ergebnis", pick: "Heimsieg", prob: p }, { market: "Ergebnis", pick: "Unentschieden", prob: 0.2 }] } });
describe("Tagesüberblick", () => {
  it("sortiert nach klarster Modellwahrscheinlichkeit, ignoriert niedrige Qualität und laufende Spiele", () => {
    const u = ueberblick([m("a", 0.5), m("b", 0.8), m("c", 0.9, "pre", "niedrig"), m("d", 0.95, "in")]);
    expect(u.klarste.map((x) => x.id)).toEqual(["b", "a"]); expect(u.spiele).toBe(3); expect(u.mitModell).toBe(2);
  });
  it("leer", () => { expect(ueberblick([])).toEqual({ spiele: 0, mitModell: 0, ligen: 0, klarste: [] }); });
  it("ab 12 Uhr Berlin", () => { expect(ueberblickOffen(new Date("2026-12-19T10:59:00Z"))).toBe(false); expect(ueberblickOffen(new Date("2026-12-19T11:00:00Z"))).toBe(true); });
});
