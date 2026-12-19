import { describe, it, expect } from "vitest";
import { okLeg, parseLegs, toggleLeg, totalOdds, parseSlips, MAX_LEGS } from "../lib/schein";
const L = (id: string, pick = "Heimsieg", odds = 1.5) => ({ id, title: "A – B", pick, odds, kickoff: "2026-12-20T15:00:00Z" });
describe("Scheinrechner", () => {
  it("prüft Legs streng", () => { expect(okLeg(L("eng.1:1234"))).not.toBeNull(); expect(okLeg(L("kaputt"))).toBeNull(); expect(okLeg(L("eng.1:1234", "x", 0.5))).toBeNull(); expect(okLeg(L("eng.1:1234", "x", NaN))).toBeNull(); expect(okLeg({ ...L("eng.1:1234"), kickoff: "kaputt" })).toBeNull(); expect(okLeg(L("eng.1:1234", "x", 1e6))).toBeNull(); });
  it("ein Tipp pro Spiel: gleicher entfernt, anderer ersetzt", () => {
    let s = toggleLeg([], L("eng.1:1234")); expect(s).toHaveLength(1);
    s = toggleLeg(s, L("eng.1:1234", "Auswärtssieg", 3)); expect(s).toHaveLength(1); expect(s[0].pick).toBe("Auswärtssieg");
    s = toggleLeg(s, L("eng.1:1234", "Auswärtssieg", 3)); expect(s).toHaveLength(0);
  });
  it("Obergrenze", () => { let s: any[] = []; for (let i = 0; i < MAX_LEGS + 3; i++) s = toggleLeg(s, L(`eng.1:${1000 + i}`)); expect(s).toHaveLength(MAX_LEGS); });
  it("Gesamtquote ist das gerundete Produkt", () => { expect(totalOdds([L("eng.1:1000", "a", 1.5), L("eng.1:1001", "a", 2.32)])).toBe(3.48); expect(totalOdds([])).toBeUndefined(); });
  it("liest defensiv und ohne Doppelte", () => { expect(parseLegs("kaputt")).toEqual([]); expect(parseLegs(JSON.stringify([L("eng.1:1000"), L("eng.1:1000", "x"), { id: 1 }]))).toHaveLength(1); });
  it("gespeicherte Scheine: ohne Legs oder Datum verworfen", () => { const ok = { id: "s1", name: "", legs: [L("eng.1:1000")], savedAt: "2026-12-19T10:00:00Z" }; expect(parseSlips(JSON.stringify([ok, { ...ok, legs: [] }, { ...ok, savedAt: "x" }, ok]))).toHaveLength(1); expect(parseSlips(JSON.stringify([ok]))[0].name).toBe("Mein Schein"); });
});
