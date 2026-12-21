import { describe, it, expect } from "vitest";
import { parseTsdbEvent, splitCard, splitBout } from "../lib/providers/tsdb";
import { toEv, sportOfSlug, sourceOf } from "../lib/ev";

// Einträge wie am 21.12.2026 von TheSportsDB geliefert (DEL2 Spieltag 28/29, OKTAGON 100), gekürzt.
const NOW = Date.parse("2026-12-21T17:00:00Z");
const del2 = { idEvent: "2518667", strTimestamp: "2026-12-23T18:30:00", strHomeTeam: "Lausitzer Füchse", strAwayTeam: "Bad Nauheim", intHomeScore: null, intAwayScore: null, strTime: "18:30:00", strTimeLocal: "19:30:00",
  strHomeTeamBadge: "https://r2.thesportsdb.com/images/media/team/badge/3omp4e1783336928.png", strAwayTeamBadge: "javascript:alert(1)", strVenue: "Eisarena Weißwasser", strStatus: "NS", strPostponed: "no" };
const okt = { idEvent: "2610209", strTimestamp: "2026-12-29T00:00:00", strEvent: "Oktagon 100 Jotko vs Muradov", strHomeTeam: null, strAwayTeam: null, strTime: "00:00:00", strTimeLocal: "", strVenue: "O2 Arena Prague", strCity: "Prague", strStatus: "", strPostponed: "no" };

describe("TheSportsDB: DEL2, OKTAGON, Boxen", () => {
  it("DEL2-Spiel: Uhrzeit in UTC, nur https-Wappen der Quelle, Sportart Eishockey, Quelle genannt", () => {
    const m = parseTsdbEvent(del2, "ger.del2", NOW)!;
    expect(m).toMatchObject({ id: "ger.del2:2518667", home: "Lausitzer Füchse", away: "Bad Nauheim", kickoff: "2026-12-23T18:30:00.000Z", state: "pre", awayLogo: undefined });
    expect(m.homeLogo).toContain("r2.thesportsdb.com");
    expect(sportOfSlug("ger.del2")).toBe("eishockey"); expect(sourceOf("ger.del2")).toBe("TheSportsDB");
  });
  it("Ergebnis nach Verlängerung und Penaltyschießen, abgesagt, verlegt", () => {
    const ot = parseTsdbEvent({ ...del2, intHomeScore: "3", intAwayScore: "2", strStatus: "AOT", strTimestamp: "2026-12-19T18:30:00" }, "ger.del2", NOW)!;
    expect(toEv({ ...ot, league: "DEL2" }, "x")).toMatchObject({ state: "post", end: "n. V.", a: { score: 3 }, b: { score: 2 } });
    const so = parseTsdbEvent({ ...del2, intHomeScore: "4", intAwayScore: "3", strStatus: "AP", strTimestamp: "2026-12-19T18:30:00" }, "ger.del2", NOW)!;
    expect(toEv({ ...so, league: "DEL2" }, "x").end).toBe("n. P.");
    expect(toEv({ ...parseTsdbEvent({ ...del2, strStatus: "CANC" }, "ger.del2", NOW)!, league: "DEL2" }, "x").state).toBe("abgesagt");
    expect(toEv({ ...parseTsdbEvent({ ...del2, strPostponed: "yes" }, "ger.del2", NOW)!, league: "DEL2" }, "x").state).toBe("verlegt");
  });
  it("ohne Ergebnis: nie ein erfundener Stand. Kurz nach Beginn Hinweis, später „Ergebnis fehlt“", () => {
    const old = toEv({ ...parseTsdbEvent({ ...del2, strTimestamp: "2026-12-19T18:30:00" }, "ger.del2", NOW)!, league: "DEL2" }, "x");
    expect(old).toMatchObject({ state: "post", end: "Ergebnis fehlt", a: { score: null }, b: { score: null } });
    const running = parseTsdbEvent({ ...del2, strTimestamp: "2026-12-21T16:00:00" }, "ger.del2", NOW)!;
    expect(running).toMatchObject({ state: "pre", result: "Begonnen laut Plan · kein Live-Stand in der Quelle" });
  });
  it("Zeitstempel mit Zone, Ortszeit 00:00 heißt unbekannt, Hostname exakt", () => {
    expect(parseTsdbEvent({ ...del2, strTimestamp: "2026-12-23T18:30:00+00:00" }, "ger.del2", NOW)!.kickoff).toBe("2026-12-23T18:30:00.000Z");
    expect(parseTsdbEvent({ ...okt, strTimeLocal: "00:00:00" }, "oktagon", NOW)!.timeUnknown).toBe(true);
    expect(parseTsdbEvent({ ...del2, strHomeTeamBadge: "https://evilthesportsdb.com/x.png" }, "ger.del2", NOW)!.homeLogo).toBeUndefined();
  });
  it("OKTAGON: Kampfabend mit Hauptkampf, Uhrzeit unbekannt", () => {
    const m = parseTsdbEvent(okt, "oktagon", NOW)!;
    expect(m).toMatchObject({ home: "Oktagon 100", away: "Hauptkampf: Jotko gegen Muradov", timeUnknown: true, sub: "O2 Arena Prague, Prague" });
    expect(sportOfSlug("oktagon")).toBe("mma");
    expect(toEv({ ...m, league: "OKTAGON" }, "x")).toMatchObject({ timeKind: "unbekannt", solo: true });
    const past = parseTsdbEvent({ ...okt, strTimestamp: "2026-12-12T17:00:00", strTimeLocal: "18:00:00" }, "oktagon", NOW)!;
    expect(toEv({ ...past, league: "OKTAGON" }, "x")).toMatchObject({ state: "post", end: "Ergebnis fehlt" });
  });
  it("Boxen: Paarung aus dem Namen, ohne Paarung kein Eintrag", () => {
    expect(splitBout("Tyson Fury vs Arslanbek Makhmudov")).toEqual(["Tyson Fury", "Arslanbek Makhmudov"]);
    expect(splitBout("Leigh Wood vs Josh Warrington 2")).toEqual(["Leigh Wood", "Josh Warrington 2"]);
    expect(splitBout("U Next Boxing 5")).toBeNull();
    expect(parseTsdbEvent({ ...okt, idEvent: "1", strEvent: "U Next Boxing 5", strTimestamp: "2026-12-30T12:00:00" }, "boxen", NOW)).toBeNull();
    expect(sportOfSlug("boxen")).toBe("boxen");
    expect(splitCard("Kampfabend ohne Nummer")).toEqual({ title: "Kampfabend ohne Nummer" });
  });
  it("ungültige Einträge werden verworfen", () => {
    expect(parseTsdbEvent({ ...del2, idEvent: "x;drop" }, "ger.del2", NOW)).toBeNull();
    expect(parseTsdbEvent({ ...del2, strTimestamp: "" }, "ger.del2", NOW)).toBeNull();
    expect(parseTsdbEvent(del2, "unbekannt", NOW)).toBeNull();
  });
});

import { vi, afterEach } from "vitest";
import { tsdbWindow } from "../lib/providers/tsdb";
describe("TheSportsDB: Abruf", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it("ein gescheiterter Spieltag ist ein Fehler, keine still gespeicherte Lücke", async () => {
    vi.stubGlobal("fetch", vi.fn(async (u: string) => (u.includes("eventsnextleague") ? new Response(JSON.stringify({ events: [{ ...del2, intRound: "29", strSeason: "2026-2027" }] }))
      : u.includes("r=30") ? new Response("zu viele", { status: 429 }) : new Response(JSON.stringify({ events: [del2] })))));
    await expect(tsdbWindow("ger.del2", NOW)).rejects.toThrow(/teilweise nicht erreichbar \(HTTP 429\)/);
  });
  it("Abrufzeit steht an jedem Spiel", async () => {
    vi.stubGlobal("fetch", vi.fn(async (u: string) => new Response(JSON.stringify({ events: [{ ...del2, intRound: "29", strSeason: "2026-2027" }] }))));
    const ms = await tsdbWindow("ger.del2", NOW);
    expect(ms).toHaveLength(1); expect(Date.parse(ms[0].asOf!)).toBeGreaterThan(0);
  });
});
