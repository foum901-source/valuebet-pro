import { describe, it, expect } from "vitest";
import { parseOpenLiga, parseOpenLigaTable, seasonOf, isOpenLiga } from "../lib/providers/openliga";
// Konstruierte Testdaten nach der am 19.12.2026 geprüften Feldstruktur (keine echten Spiele).
const t = (name: string, icon = "https://example.org/a.svg") => ({ teamName: name, teamIconUrl: icon });
const base = { team1: t("A"), team2: t("B"), matchResults: [], goals: [], matchIsFinished: false };
const NOW = new Date("2026-12-19T15:00:00Z");
describe("OpenLigaDB", () => {
  it("Saison: ab Juli aktuelles Jahr, davor Vorjahr", () => { expect(seasonOf(new Date("2026-12-19T00:00:00Z"))).toBe(2026); expect(seasonOf(new Date("2027-03-01T00:00:00Z"))).toBe(2026); expect(seasonOf(new Date("2027-07-01T00:00:00Z"))).toBe(2027); });
  it("nur 3. Liga läuft über diese Quelle", () => { expect(isOpenLiga("ger.3")).toBe(true); expect(isOpenLiga("ger.1")).toBe(false); });
  it("vor Anpfiff: pre, ohne Ergebnis", () => { const [m] = parseOpenLiga([{ ...base, matchID: 5, matchDateTimeUTC: "2026-12-19T17:00:00Z" }], "ger.3", NOW); expect(m).toMatchObject({ id: "ger.3:5", state: "pre", home: "A", away: "B" }); expect(m.homeScore).toBeUndefined(); });
  it("beendet: Endergebnis (Typ 2) wird genommen", () => { const [m] = parseOpenLiga([{ ...base, matchID: 6, matchDateTimeUTC: "2026-12-19T13:00:00Z", matchIsFinished: true, matchResults: [{ resultTypeID: 1, pointsTeam1: 0, pointsTeam2: 1 }, { resultTypeID: 2, pointsTeam1: 2, pointsTeam2: 1 }] }], "ger.3", NOW); expect(m).toMatchObject({ state: "post", homeScore: 2, awayScore: 1 }); });
  it("wertet fehlende oder ungültige Tore weder im Endstand noch live als Null", () => {
    const game = { ...base, matchID: 47, matchDateTimeUTC: "2026-12-19T14:00:00Z" };
    for (const bad of [null, undefined, "", "  ", false, true, [], [1], {}, -1, 0.3, "1.5", 100, "0x10"]) {
      const [end] = parseOpenLiga([{ ...game, matchIsFinished: true, matchResults: [{ resultTypeID: 2, pointsTeam1: bad, pointsTeam2: bad }] }], "ger.3", NOW);
      expect(end.homeScore).toBeUndefined();
      expect(end.awayScore).toBeUndefined();
      const [live] = parseOpenLiga([{ ...game, goals: [{ scoreTeam1: 1, scoreTeam2: bad }] }], "ger.3", NOW);
      expect(live.awayScore).toBeUndefined();
    }
    const [draw] = parseOpenLiga([{ ...game, matchIsFinished: true, matchResults: [{ resultTypeID: 2, pointsTeam1: 0, pointsTeam2: "0" }] }], "ger.3", NOW);
    expect(draw).toMatchObject({ state: "post", homeScore: 0, awayScore: 0 });
  });
  it("läuft: Stand aus dem letzten Tor, ohne Tor unbekannt statt 0:0", () => {
    const g = [{ scoreTeam1: 1, scoreTeam2: 0 }, { scoreTeam1: 1, scoreTeam2: 1 }];
    const [a] = parseOpenLiga([{ ...base, matchID: 7, matchDateTimeUTC: "2026-12-19T14:00:00Z", goals: g }], "ger.3", NOW); expect(a).toMatchObject({ state: "in", homeScore: 1, awayScore: 1 });
    const [b] = parseOpenLiga([{ ...base, matchID: 8, matchDateTimeUTC: "2026-12-19T14:00:00Z" }], "ger.3", NOW); expect(b.state).toBe("in"); expect(b.homeScore).toBeUndefined();
  });
  it("nicht gemeldet nach über 3 Stunden, nach 24 Stunden kein beendet behaupten", () => {
    const [a] = parseOpenLiga([{ ...base, matchID: 9, matchDateTimeUTC: "2026-12-19T10:00:00Z" }], "ger.3", NOW); expect(a.clock).toBe("Ergebnis noch nicht gemeldet");
    const [b] = parseOpenLiga([{ ...base, matchID: 10, matchDateTimeUTC: "2026-12-18T10:00:00Z" }], "ger.3", NOW); expect(b.state).toBe("pre"); expect(b.homeScore).toBeUndefined();
    const [c] = parseOpenLiga([{ ...base, matchID: 14, matchDateTimeUTC: "2026-12-19T13:00:00Z", matchIsFinished: true, matchResults: [{ resultTypeID: 1, pointsTeam1: 1, pointsTeam2: 0 }] }], "ger.3", NOW); expect(c.state).toBe("post"); expect(c.homeScore).toBeUndefined();
  });
  it("verwirft kaputte Einträge und unsichere Bild-Links", () => {
    const r = parseOpenLiga([null, { matchID: "x" }, { ...base, matchID: 11, matchDateTimeUTC: "kaputt" }, { ...base, matchID: 12, matchDateTimeUTC: "2026-12-20T10:00:00Z", team1: t("A", "javascript:alert(1)") }, { ...base, matchID: 13, matchDateTimeUTC: "2026-12-20T10:00:00Z", team1: { teamName: "" } }], "ger.3", NOW);
    expect(r).toHaveLength(1); expect(r[0].homeLogo).toBeUndefined();
  });
  it("Tabelle: Spiele, Tore, Gegentore; ohne Spiele wird verworfen", () => {
    const s = parseOpenLigaTable([{ teamName: "A", matches: 18, goals: 52, opponentGoals: 21, points: 44, won: 14, draw: 2, lost: 2 }, { teamName: "B", matches: 0, goals: 0, opponentGoals: 0 }, { teamName: "C", matches: "x" }]);
    expect(s).toEqual([{ team: "A", gp: 18, gf: 52, ga: 21, rank: 1, pts: 44, w: 14, d: 2, l: 2 }]);
  });
  it("verwirft unvollständige Tabellenzeilen und unterscheidet fehlende Werte von Null", () => {
    const row = { teamName: "A", matches: "35", goals: "105", opponentGoals: 0, won: "0", points: "-2", draw: null, lost: "" };
    for (const bad of [null, undefined, " ", false, [], -1, 1.2]) {
      expect(parseOpenLigaTable([{ ...row, goals: bad }, { ...row, opponentGoals: bad }, { ...row, matches: bad }])).toEqual([]);
    }
    const [valid, missing] = parseOpenLigaTable([row, { ...row, teamName: "B", points: null }]);
    expect(valid).toMatchObject({ gp: 35, gf: 105, ga: 0, w: 0, pts: -2 });
    expect(valid.d).toBeUndefined();
    expect(valid.l).toBeUndefined();
    expect(missing.pts).toBeUndefined();
  });
  it("keine Liste: leere Antwort", () => { expect(parseOpenLiga({ error: 1 }, "ger.3", NOW)).toEqual([]); expect(parseOpenLigaTable(null)).toEqual([]); });
});
