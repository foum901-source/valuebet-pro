import { describe, it, expect } from "vitest";
import { parseFightDay, parseTennisDay, weightDe, methodDe, setsText, roundDe, parseRankings } from "../lib/providers/espnSolo";
import { toEv, sportOfSlug } from "../lib/ev";
import { winner } from "../lib/sport";

// Ausschnitte echter ESPN-Antworten vom 21.12.2026 (UFC 335 am 12.12.2026, Next Gen ATP Finals 2026), auf die genutzten Felder gekürzt.
const ath = (name: string, flag = "usa") => ({ displayName: name, fullName: name, flag: { href: `https://a.espncdn.com/i/teamlogos/countries/500/${flag}.png` } });
const UFC = { events: [{ id: "600061401", date: "2026-12-12T22:00Z", name: "UFC 335: Oliveira vs. Lopes", shortName: "UFC 335", competitions: [
  { id: "401938971", date: "2026-12-12T22:00Z", type: { abbreviation: "W Strawweight" }, venue: { fullName: "T-Mobile Arena" }, format: { regulation: { periods: 3 } },
    competitors: [{ order: 1, winner: true, athlete: ath("Angela Hill"), records: [{ summary: "20-16-0" }] }, { order: 2, winner: false, athlete: ath("Shanelle Dyer", "eng"), records: [{ summary: "8-2-0" }] }],
    status: { displayClock: "5:00", period: 3, type: { name: "STATUS_FINAL", state: "post", completed: true, detail: "Final" } },
    details: [{ type: { text: "Unofficial Winner Decision" } }, { type: { text: "Results" } }] },
  { id: "401930356", date: "2026-12-13T00:00Z", type: { abbreviation: "Catch Weight" }, format: { regulation: { periods: 3 } },
    competitors: [{ order: 2, winner: true, athlete: ath("Junior Tafa", "aus") }, { order: 1, winner: false, athlete: ath("Quentin Pasley") }],
    status: { displayClock: "3:54", period: 1, type: { name: "STATUS_FINAL", state: "post", completed: true } },
    details: [{ type: { text: "Results" } }, { type: { text: "Unofficial Winner Kotko" } }] },
  { id: "401937587", date: "2026-12-13T00:00Z", type: { abbreviation: "Lightweight" }, format: { regulation: { periods: 3 } },
    competitors: [{ order: 2, winner: false, athlete: ath("Chris Padilla") }, { order: 1, winner: false, athlete: ath("Chase Hooper") }],
    status: { displayClock: "1:28", period: 2, type: { name: "STATUS_FINAL", state: "post", completed: true } }, details: [{ type: { text: "Results" } }] },
  { id: "401936041", date: "2027-01-16T22:00Z", type: { abbreviation: "W Strawweight" }, format: { regulation: { periods: 3 } },
    competitors: [{ order: 2, winner: false, athlete: ath("Karolina Kowalkiewicz", "pol") }, { order: 1, winner: false, athlete: ath("Sam Hughes") }],
    status: { displayClock: "-", period: 0, type: { name: "STATUS_SCHEDULED", state: "pre", completed: false } } },
] }] };
const ATP = { events: [{ id: "865-2026", name: "Next Gen ATP Finals", groupings: [
  { grouping: { slug: "mens-singles" }, competitions: [{ id: "187758", date: "2026-12-09T13:10Z", timeValid: true, venue: { fullName: "Reggio Calabria, Italy", court: "Centre Court" }, round: { displayName: "Group Stage" },
    status: { period: 5, type: { name: "STATUS_FINAL", state: "post", completed: true } },
    competitors: [
      { homeAway: "away", order: 2, winner: false, athlete: ath("Pierluigi Basile", "ita"), linescores: [{ value: 4, winner: true }, { value: 4, winner: true }, { value: 1, winner: false }, { value: 3, tiebreak: 9, winner: false }, { value: 3, tiebreak: 7, winner: false }] },
      { homeAway: "home", order: 1, winner: true, athlete: ath("Moise Kouame", "fra"), linescores: [{ value: 2, winner: false }, { value: 2, winner: false }, { value: 4, winner: true }, { value: 4, tiebreak: 11, winner: true }, { value: 4, tiebreak: 9, winner: true }] },
    ] }] },
  { grouping: { slug: "mens-doubles" }, competitions: [{ id: "999", competitors: [{ homeAway: "home", athlete: ath("A") }, { homeAway: "away", athlete: ath("B") }], status: { type: { state: "pre" } } }] },
] }] };

describe("ESPN MMA (UFC, PFL)", () => {
  const ms = parseFightDay(UFC, "ufc");
  it("ein Eintrag je Kampf, rote Ecke zuerst (order 1)", () => {
    expect(ms.map((m) => m.id)).toEqual(["ufc:401938971", "ufc:401930356", "ufc:401937587", "ufc:401936041"]);
    expect(ms[1]).toMatchObject({ home: "Quentin Pasley", away: "Junior Tafa" });
  });
  it("Sieger, Siegart und Runde aus der Quelle", () => {
    expect(ms[0]).toMatchObject({ won: "home", result: "Hill gewinnt nach Punkten", sub: "UFC 335 · Strohgewicht (Frauen) · 3 Runden", homeRecord: "20-16-0", awayFlag: "ENG" });
    expect(ms[1]).toMatchObject({ won: "away", result: "Tafa gewinnt durch KO/TKO · Runde 1, 3:54" });
    expect(ms[2]).toMatchObject({ won: null, result: "Sieger nicht in der Quelle" });
    const draw = parseFightDay({ events: [{ ...UFC.events[0], competitions: [{ ...UFC.events[0].competitions[2], details: [{ type: { text: "Unofficial Draw" } }] }] }] }, "ufc");
    expect(draw[0].result).toBe("Unentschieden");
    expect(ms[3]).toMatchObject({ state: "pre", won: undefined, result: undefined });
  });
  it("in der Liste: keine Zahlen als Ergebnis, Sieger hervorgehoben, Sportart MMA", () => {
    expect(sportOfSlug("ufc")).toBe("mma"); expect(sportOfSlug("pfl")).toBe("mma");
    const e = toEv({ ...ms[1], league: "UFC" }, "2026-12-21T12:00:00Z");
    expect(e).toMatchObject({ sport: "mma", state: "post", won: "b", note: "Tafa gewinnt durch KO/TKO · Runde 1, 3:54", sub: "UFC 335 · Catchweight · 3 Runden" });
    expect(e.a.score).toBeNull(); expect(winner(e)).toBe("b"); expect(toEv({ ...ms[0], league: "UFC" }, "x").rec).toEqual(["20-16-0", "8-2-0"]);
    expect(winner(toEv({ ...ms[2], league: "UFC" }, "2026-12-21T12:00:00Z"))).toBeNull();
  });
  it("Hilfen", () => {
    expect(weightDe("Light Heavyweight")).toBe("Halbschwergewicht"); expect(weightDe("Openweight")).toBe("Openweight");
    expect(methodDe([{ type: { text: "Unofficial Winner Submission" } }])).toBe("Aufgabe"); expect(methodDe([])).toBeUndefined();
  });
  it("leere oder kaputte Antworten ergeben keine Einträge", () => {
    expect(parseFightDay({ events: [] }, "ufc")).toEqual([]); expect(parseFightDay(null, "ufc")).toEqual([]);
    expect(parseFightDay({ events: [{ competitions: [{ id: "1", competitors: [{ order: 1, athlete: {} }] }] }] }, "ufc")).toEqual([]);
  });
});

describe("ESPN Tennis (ATP, WTA)", () => {
  const ms = parseTennisDay(ATP, "atp");
  it("nur Einzel, Sätze gezählt, Satzergebnisse mit Tiebreak", () => {
    expect(ms).toHaveLength(1);
    expect(ms[0]).toMatchObject({ id: "atp:187758", home: "Moise Kouame", away: "Pierluigi Basile", homeScore: 3, awayScore: 2, won: "home",
      result: "2:4 2:4 4:1 4:3 (11:9) 4:3 (9:7)", sub: "Next Gen ATP Finals · Gruppenphase", venue: "Reggio Calabria, Italy · Centre Court" });
    expect(sportOfSlug("atp")).toBe("tennis"); expect(sportOfSlug("wta")).toBe("tennis");
  });
  it("Hilfen", () => {
    expect(roundDe("Round of 16")).toBe("Achtelfinale"); expect(roundDe("Qualifying 2nd Round")).toBe("Qualifikation");
    expect(setsText([{ value: 6 }], [{ value: 4 }, { value: 2 }])).toBeUndefined();
  });
  it("Zeit ohne feste Uhrzeit heißt im Anschluss", () => {
    const pre = parseTennisDay({ events: [{ name: "X", groupings: [{ grouping: { slug: "womens-singles" }, competitions: [{ id: "5", date: "2027-01-12T00:00Z", timeValid: false, status: { type: { state: "pre" } },
      competitors: [{ homeAway: "home", athlete: ath("Eva A") }, { homeAway: "away", athlete: ath("Ida B") }] }] }] }] }, "wta");
    expect(pre[0]).toMatchObject({ timeUnknown: true, homeScore: undefined });
    expect(toEv({ ...pre[0], league: "WTA" }, "2026-12-21T12:00:00Z").timeKind).toBe("anschluss");
  });
});

describe("ESPN Tennis-Weltrangliste", () => {
  it("Platz, Vorplatz, Punkte, Land (Ausschnitt WTA vom 21.12.2026)", () => {
    const j = { rankings: [{ ranks: [{ current: 2, previous: 2, points: 7806.0, athlete: { displayName: "Mirra Andreeva", citizenshipCountry: "RUS" } }, { current: 1, previous: 1, points: 8099.0, athlete: { displayName: "Elena Rybakina", citizenshipCountry: "KAZ" } }, { current: 0, athlete: { displayName: "Fehler" } }] }] };
    expect(parseRankings(j)).toEqual([{ rank: 1, prev: 1, points: 8099, name: "Elena Rybakina", country: "KAZ" }, { rank: 2, prev: 2, points: 7806, name: "Mirra Andreeva", country: "RUS" }]);
    expect(parseRankings({})).toEqual([]);
  });
});
