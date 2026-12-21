import { describe, it, expect, vi } from "vitest";
import { hitRate } from "../lib/guete";
import { redact } from "../lib/errors";
import { memo, memoClear } from "../lib/memo";
import type { BRow } from "../lib/bilanz";
const row = (f: string, sel: string, p: number, won: boolean, league = "ger.1"): BRow => ({ fixture_id: f, market: "Ergebnis", selection: sel, model_prob: p, status: won ? "gewonnen" : "verloren", league, kickoff: "2026-12-10T15:00:00Z" } as BRow);
describe("Befunde der unabhängigen Prüfung (V6.2)", () => {
  it("Raten-Vergleich aus den Daten: Fußball drei Ausgänge, Basketball zwei", () => {
    const soccer = [row("a", "Heimsieg", 0.5, true), row("a", "Unentschieden", 0.3, false), row("a", "Auswärtssieg", 0.2, false)];
    const nba = [row("b", "Heimsieg", 0.6, false, "nba"), row("b", "Auswärtssieg", 0.4, true, "nba")];
    expect(hitRate(soccer).guess).toBeCloseTo(1 / 3, 6);
    expect(hitRate(nba).guess).toBeCloseTo(1 / 2, 6);
    const both = hitRate([...soccer, ...nba]); expect(both.guess).toBeCloseTo((1 / 3 + 1 / 2) / 2, 6); expect(both).toMatchObject({ games: 2, hits: 1 });
    expect(hitRate([]).guess).toBeNull();
  });
  it("Server-Log schwärzt Schlüssel, Bearer-Token und JWT", () => {
    const s = redact("401 authorization: Bearer abc.def apikey=sk_live_123 token=xyz eyJhbGciOi.eyJzdWIi.sig");
    for (const bad of ["abc.def", "sk_live_123", "xyz", "eyJhbGciOi"]) expect(s).not.toContain(bad);
    expect(s).toContain("401");
  });
  it("Zwischenspeicher: ein Abruf für gleichzeitige Anfragen, neu nach Ablauf, Fehler werden nicht gespeichert", async () => {
    memoClear(); const load = vi.fn(async () => [1, 2]);
    const [a, b] = await Promise.all([memo("k", 1000, load, 0), memo("k", 1000, load, 10)]);
    expect(a).toEqual([1, 2]); expect(b).toBe(a); expect(load).toHaveBeenCalledTimes(1);
    await memo("k", 1000, load, 2000); expect(load).toHaveBeenCalledTimes(2);
    const bad = vi.fn(async () => { throw new Error("weg"); });
    await expect(memo("e", 1000, bad, 0)).rejects.toThrow(); await Promise.resolve();
    await expect(memo("e", 1000, bad, 1)).rejects.toThrow(); expect(bad).toHaveBeenCalledTimes(2);
  });
});
import { errorSummary } from "../lib/ev";
describe("Ladefehler kurz zusammengefasst", () => {
  it("gleicher Grund wird zusammengefasst, Rest gezählt", () => {
    expect(errorSummary(["3. Liga: Quelle nicht erreichbar", "DEL: Quelle nicht erreichbar", "Frauen-Bundesliga: Quelle nicht erreichbar"])).toBe("3. Liga, DEL und Frauen-Bundesliga: Quelle nicht erreichbar");
    expect(errorSummary(["A: x", "B: y", "C: z", "D: w"])).toBe("A: x · B: y · C: z · und 1 weitere");
    expect(errorSummary(["Zeitüberschreitung"])).toBe("Zeitüberschreitung");
  });
});
