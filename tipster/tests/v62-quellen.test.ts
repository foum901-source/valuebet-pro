import { describe, it, expect } from "vitest";
import { OPENLIGA_SLUGS, parseOpenLiga } from "../lib/providers/openliga";
import { LEAGUES } from "../lib/leagues";
import { sportOfSlug } from "../lib/ev";
const NOW = new Date("2026-12-20T20:00:00Z");
const m = (id: number, results: unknown[], extra: object = {}) => ({ matchID: id, matchDateTimeUTC: "2026-12-18T18:30:00Z", matchIsFinished: true, matchResults: results, goals: [], team1: { teamName: "Eisbären Berlin" }, team2: { teamName: "Adler Mannheim" }, ...extra });
describe("Neue freie Quellen (V6.2): DEL und Frauen-Bundesliga über OpenLigaDB", () => {
  it("DEL und Frauen-Bundesliga sind angebunden, mit richtiger Sportart, ohne ungeprüftes Modell", () => {
    expect(OPENLIGA_SLUGS["ger.del"]).toBe("del"); expect(OPENLIGA_SLUGS["ger.w.1"]).toBe("ffb1");
    expect(sportOfSlug("ger.del")).toBe("eishockey"); expect(sportOfSlug("ger.w.1")).toBe("fussball");
    for (const s of ["ger.del", "ger.w.1"]) expect(LEAGUES.find((l) => l.slug === s)).toMatchObject({ source: "OpenLigaDB", noModel: true });
  });
  it("DEL: Endstand nach Penaltyschießen oder Verlängerung, nicht das Ergebnis nach 60 Minuten", () => {
    const res = (n: string, k: string, id: number, a: number, b: number) => ({ resultName: n, resultTypeKind: k, resultTypeID: id, pointsTeam1: a, pointsTeam2: b });
    const [pen] = parseOpenLiga([m(1, [res("3.Drittel", "", 2, 3, 3), res("Overtime", "AfterExtraTime", 3, 3, 3), res("Penalty", "AfterPenalties", 4, 4, 3)])], "ger.del", NOW);
    expect(pen).toMatchObject({ homeScore: 4, awayScore: 3, detail: "n. P.", state: "post" });
    const [ot] = parseOpenLiga([m(2, [res("3.Drittel", "", 2, 3, 3), res("Overtime", "AfterExtraTime", 3, 4, 3)])], "ger.del", NOW);
    expect(ot).toMatchObject({ homeScore: 4, awayScore: 3, detail: "n. V." });
    const [reg] = parseOpenLiga([m(3, [res("3.Drittel", "", 2, 5, 0)])], "ger.del", NOW);
    expect(reg).toMatchObject({ homeScore: 5, awayScore: 0 }); expect(reg.detail).toBeUndefined();
  });
  it("Fußball bleibt beim Endergebnis, nie die Halbzeit", () => {
    const [f] = parseOpenLiga([m(4, [{ resultName: "Halbzeit", resultTypeID: 1, pointsTeam1: 1, pointsTeam2: 0 }, { resultName: "Endergebnis", resultTypeID: 2, pointsTeam1: 2, pointsTeam2: 2 }])], "ger.w.1", NOW);
    expect(f).toMatchObject({ homeScore: 2, awayScore: 2 }); expect(f.detail).toBeUndefined();
  });
  it("DEL mit echten Feldern (14. Spieltag 2026, per WebFetch am 21.12.2026 gelesen)", () => {
    const R = (n: string, id: number, k: string, o: number, a: number, b: number) => ({ resultName: n, resultTypeID: id, resultTypeKind: k, resultOrderID: o, pointsTeam1: a, pointsTeam2: b });
    const D = [R("1.Drittel", 1, "HalfTime", 1, 1, 0), R("2.Drittel", 1, "HalfTime", 2, 2, 1)];
    const [ot] = parseOpenLiga([m(11, [...D, R("3.Drittel", 2, "After90Minutes", 3, 3, 3), R("Overtime", 4, "AfterExtraTime", 4, 4, 3)])], "ger.del", NOW);
    expect(ot).toMatchObject({ homeScore: 4, awayScore: 3, detail: "n. V." });
    const [pen] = parseOpenLiga([m(12, [...D, R("3.Drittel", 2, "After90Minutes", 3, 2, 2), R("Penalty", 5, "AfterPenalties", 5, 3, 2)])], "ger.del", NOW);
    expect(pen).toMatchObject({ homeScore: 3, awayScore: 2, detail: "n. P." });
    // So in der Quelle: 3. Drittel mit resultTypeID 1, das Ergebnis gilt trotzdem.
    const [odd] = parseOpenLiga([m(13, [...D, R("3.Drittel", 1, "After90Minutes", 3, 1, 3)])], "ger.del", NOW);
    expect(odd).toMatchObject({ homeScore: 1, awayScore: 3, state: "post" });
    // Gleichstand ohne Verlängerung im Eishockey: kein erfundener Endstand.
    const [tie] = parseOpenLiga([m(14, [...D, R("3.Drittel", 2, "After90Minutes", 3, 3, 3)])], "ger.del", NOW);
    expect(tie.homeScore).toBeUndefined(); expect(tie.clock).toBe("Ergebnis noch nicht vollständig gemeldet");
    // Nur die Halbzeit gemeldet: kein Endstand.
    const [half] = parseOpenLiga([m(15, D)], "ger.del", NOW); expect(half.homeScore).toBeUndefined();
  });
});
