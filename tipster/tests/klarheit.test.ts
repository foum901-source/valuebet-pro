import { describe, it, expect } from "vitest";
import { klarheit, maxProb, isTopspiel } from "../lib/klarheit";
const mk = (h: number, d: number, a: number, quality: "gut" | "mittel" | "niedrig" = "gut", ranks?: any) => ({ quality, ranks, picks: [{ pick: "Heimsieg", prob: h }, { pick: "Unentschieden", prob: d }, { pick: "Auswärtssieg", prob: a }] });
describe("Klarheit", () => {
  it("klar ab 55 % bei brauchbarer Datenlage", () => { expect(klarheit(mk(0.62, 0.21, 0.17))).toBe("klar"); expect(klarheit(mk(0.62, 0.21, 0.17, "mittel"))).toBe("klar"); });
  it("dünne Datenlage ist immer unsicher", () => { expect(klarheit(mk(0.7, 0.2, 0.1, "niedrig"))).toBe("unsicher"); });
  it("ausgeglichen ist unsicher, dazwischen mittel", () => { expect(klarheit(mk(0.38, 0.31, 0.31))).toBe("unsicher"); expect(klarheit(mk(0.48, 0.27, 0.25))).toBe("mittel"); });
  it("ohne Modell oder ohne alle drei Werte: keine Einordnung", () => { expect(klarheit(undefined)).toBeUndefined(); expect(maxProb({ quality: "gut", picks: [{ pick: "Heimsieg", prob: 0.5 }] })).toBeUndefined(); });
  it("Topspiel: Europapokal immer, sonst beide in den Top 6 einer großen Tabelle", () => {
    expect(isTopspiel({ slug: "uefa.champions" })).toBe(true);
    expect(isTopspiel({ slug: "eng.1", model: mk(.5, .3, .2, "gut", { home: 2, away: 5, teams: 20 }) })).toBe(true);
    expect(isTopspiel({ slug: "eng.1", model: mk(.5, .3, .2, "gut", { home: 2, away: 9, teams: 20 }) })).toBe(false);
    expect(isTopspiel({ slug: "x", model: mk(.5, .3, .2, "gut", { home: 1, away: 2, teams: 8 }) })).toBe(false);
    expect(isTopspiel({ slug: "eng.1" })).toBe(false);
  });
});
import { parseTeams, toggleTeam } from "../lib/teams";
describe("Gemerkte Teams", () => {
  it("liest defensiv", () => { expect(parseTeams("kaputt")).toEqual([]); expect(parseTeams(JSON.stringify(["FC Bayern", 5, "", "<b>x</b>", "FC Bayern"]))).toEqual(["FC Bayern"]); expect(parseTeams(null)).toEqual([]); });
  it("umschalten und Grenze", () => { expect(toggleTeam([], "Arsenal")).toEqual(["Arsenal"]); expect(toggleTeam(["Arsenal"], "Arsenal")).toEqual([]); expect(toggleTeam([], "x".repeat(61))).toEqual([]); expect(toggleTeam(Array.from({ length: 40 }, (_, i) => `T${i}`), "Neu")).toHaveLength(40); });
});

describe("Zweiweg (Basketball)", () => {
  it("bleibt ohne Einordnung, weil die Schwellen nur für Dreiweg-Modelle gelten", () => {
    expect(klarheit({ quality: "gut", picks: [{ pick: "Heimsieg", prob: 0.7 }, { pick: "Auswärtssieg", prob: 0.3 }] })).toBeUndefined();
  });
});
