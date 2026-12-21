import { describe, it, expect } from "vitest";
import { hitRate, flagOf, leagueInfo } from "../lib/guete";
import type { BRow } from "../lib/bilanz";
const r = (fixture_id: string, selection: string, model_prob: number, status: "gewonnen" | "verloren", kickoff: string, market = "Ergebnis"): BRow => ({ fixture_id, market, selection, model_prob, status, league: "ger.1", kickoff });
describe("Modellgüte für Laien (V6.2)", () => {
  it("Trefferquote zählt pro Spiel nur die wahrscheinlichste Ergebnis-Auswahl", () => {
    const rows = [
      r("a", "Heimsieg", 0.5, "gewonnen", "2026-12-01T18:00:00Z"), r("a", "Unentschieden", 0.3, "verloren", "2026-12-01T18:00:00Z"), r("a", "Doppelte Chance", 0.8, "gewonnen", "2026-12-01T18:00:00Z", "Doppelte Chance"),
      r("b", "Auswärtssieg", 0.45, "verloren", "2026-12-05T18:00:00Z"), r("b", "Heimsieg", 0.3, "gewonnen", "2026-12-05T18:00:00Z"),
      r("c", "Heimsieg", 0.6, "gewonnen", "2026-12-03T18:00:00Z"),
    ];
    expect(hitRate(rows)).toMatchObject({ games: 3, hits: 2, rate: 2 / 3, from: "2026-12-01T18:00:00Z", to: "2026-12-05T18:00:00Z" });
  });
  it("ohne Ergebnis-Vorhersagen keine Quote", () => { expect(hitRate([])).toMatchObject({ games: 0, hits: 0, rate: null, from: null, to: null }); expect(hitRate([r("x", "Über 2,5", 0.6, "gewonnen", "2026-12-01T18:00:00Z", "Tore")]).rate).toBeNull(); });
  it("Flaggen: Länder, England und Schottland mit eigener Flagge, International als Weltkugel, unbekannt leer", () => {
    expect(flagOf("Deutschland")).toBe("🇩🇪"); expect(flagOf("Spanien")).toBe("🇪🇸"); expect(flagOf("International")).toBe("🌍"); expect(flagOf("Atlantis")).toBe("");
    expect(flagOf("England")).toBe("🏴\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}"); expect(flagOf("Schottland")).toBe("🏴\u{e0067}\u{e0062}\u{e0073}\u{e0063}\u{e0074}\u{e007f}");
  });
  it("Kürzel werden zu ausgeschriebenen Wettbewerben mit Sportart", () => {
    expect(leagueInfo("eng.1")).toMatchObject({ name: "Premier League", country: "England", sport: "fussball" });
    expect(leagueInfo("nhl")).toMatchObject({ name: "NHL", country: "USA und Kanada", flag: "", sport: "eishockey" });
    expect(leagueInfo("ger.1")).toMatchObject({ name: "Bundesliga", country: "Deutschland", flag: "🇩🇪" });
    expect(leagueInfo("xyz.9").name).toBe("xyz.9");
  });
});
