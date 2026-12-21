import { describe, it, expect } from "vitest";
import { parseEvents, parseLines, parseStats, parseStatus } from "../lib/providers/espnParse";
import { applyLive, evStatus, segment, sportOfSlug, teamResult, toEv } from "../lib/ev";
import { lastNote, liveFrom } from "../lib/live";
import { applyFresh } from "../lib/liveList";
import { basketball, ADV } from "../lib/engine/basketball";
import { regulation } from "../lib/result";
import { countsFor, groupByDay, listFor, migrateMerk, parseTrack, setTipp, toggleBell, toggleStar, trackLabel, MAX_TRACK, type Snap, type TrackMap } from "../lib/track";
import { callRound, cardTotals, dueOnStart, emptyCard, lockCard, parseCard, previousBout, reminderFor, type Bout } from "../lib/fight";
import { changesSince, firstSummary, parseSeen, putSeen, seenOf, MAX_SEEN } from "../lib/visit";
import { buildDemo } from "../lib/demo";

// Nach echten Antworten vom 19./20.12.2026 nachgebaut (gekürzt).
const nbaEv = { status: { clock: 419.0, displayClock: "6:59", period: 2, type: { name: "STATUS_IN_PROGRESS", state: "in", completed: false, detail: "6:59 - 2nd Quarter", shortDetail: "6:59 - 2nd" } } };
const nbaHome = { homeAway: "home", score: "33", linescores: [{ value: 20.0, displayValue: "20", period: 1 }, { value: 13.0, displayValue: "13", period: 2 }], team: { id: "30", displayName: "Charlotte Hornets" }, statistics: [{ name: "rebounds", displayValue: "14" }, { name: "assists", displayValue: "8" }, { name: "fieldGoalPct", displayValue: "40.0" }, { name: "freeThrowPct", displayValue: "100.0" }, { name: "threePointPct", displayValue: "25.0" }] };
const nbaAway = { homeAway: "away", score: "33", linescores: [{ value: 26.0, displayValue: "26", period: 1 }, { value: 7.0, displayValue: "7", period: 2 }], team: { id: "5", displayName: "Gäste" }, statistics: [{ name: "rebounds", displayValue: "11" }, { name: "assists", displayValue: "9" }, { name: "fieldGoalPct", displayValue: "44.4" }, { name: "freeThrowPct", displayValue: "75.0" }, { name: "threePointPct", displayValue: "33.3" }] };
const soccerComp = { details: [
  { type: { id: "70", text: "Goal" }, clock: { value: 237.0, displayValue: "4'" }, team: { id: "337" }, scoreValue: 1, scoringPlay: true, redCard: false, yellowCard: false, penaltyKick: false, ownGoal: false, shootout: false, athletesInvolved: [{ displayName: "Dango Ouattara", shortName: "D. Ouattara" }] },
  { type: { id: "93", text: "Red Card" }, clock: { value: 1813.0, displayValue: "31'" }, team: { id: "337" }, scoringPlay: false, redCard: true, yellowCard: false, athletesInvolved: [{ displayName: "Caoimhín Kelleher" }] },
  { type: { id: "94", text: "Yellow Card" }, clock: { value: 2400, displayValue: "40'" }, team: { id: "361" }, yellowCard: true, athletesInvolved: [] },
  { type: { text: "Penalty - Scored" }, clock: { value: 3000, displayValue: "50'" }, team: { id: "361" }, scoringPlay: true, penaltyKick: true, athletesInvolved: [{ displayName: "A. Spieler" }] },
  { type: { text: "<b>böse</b>" }, clock: { displayValue: "" }, team: { id: "361" } },
] };

describe("ESPN-Zusatzfelder (an echten Antworten geprüft)", () => {
  it("Status: Abschnitt, Statusname, Kurztext", () => {
    expect(parseStatus(nbaEv)).toEqual({ period: 2, sname: "STATUS_IN_PROGRESS", detail: "6:59 - 2nd", done: false }); expect(parseStatus({})).toEqual({ period: undefined, sname: undefined, detail: undefined, done: undefined });
    expect(parseStatus({ status: { period: 999, type: { name: "<script>", shortDetail: "FT", completed: true } } })).toEqual({ period: undefined, sname: undefined, detail: "FT", done: true });
    expect(parseStatus({ status: { type: { name: "STATUS_FULL_TIME", completed: "ja" } } }).done).toBeUndefined(); // nur ein echtes true oder false zählt
  });
  it("Abschnittsergebnisse: vollständig oder gar nicht (keine Lücke wird zu 0)", () => {
    expect(parseLines(nbaHome)).toEqual([20, 13]); expect(parseLines({})).toBeUndefined(); expect(parseLines({ linescores: [] })).toBeUndefined();
    expect(parseLines({ linescores: [{ value: 20 }, { value: null }] })).toBeUndefined(); expect(parseLines({ linescores: [{ displayValue: "3" }, { displayValue: "0" }] })).toEqual([3, 0]);
  });
  it("Fußball-Ereignisse: Tor, Rot, Gelb, Elfmeter mit Minute, Seite und Spieler", () => {
    const e = parseEvents(soccerComp, "337", "361");
    expect(e).toHaveLength(4); expect(e[0]).toEqual({ min: "4'", sec: 237, side: "home", kind: "tor", label: "Tor", player: "Dango Ouattara" });
    expect(e[1]).toMatchObject({ kind: "rot", label: "Rote Karte", side: "home" }); expect(e[2]).toMatchObject({ kind: "gelb", side: "away", player: undefined }); expect(e[3]).toMatchObject({ kind: "elfmeter", label: "Tor (Elfmeter)" });
    expect(parseEvents({}, "1", "2")).toEqual([]); expect(parseEvents({ details: "x" })).toEqual([]);
  });
  it("letzte wichtige Änderung: Tore und Rot, keine gelben Karten", () => { expect(lastNote(parseEvents(soccerComp, "337", "361"))).toBe("50' Tor (Elfmeter) · A. Spieler"); expect(lastNote([{ min: "9'", kind: "gelb", label: "Gelbe Karte" }])).toBeUndefined(); expect(lastNote(undefined)).toBeUndefined(); });
  it("Statistik nur, wenn beide Seiten den Wert liefern", () => {
    const s = parseStats(nbaHome, nbaAway, "basketball");
    expect(s.map((x) => x.label)).toEqual(["Wurfquote", "Dreierquote", "Freiwurfquote", "Rebounds", "Assists"]); expect(s[0]).toMatchObject({ home: "40 %", away: "44,4 %", pct: true }); expect(s[3]).toMatchObject({ home: "14", away: "11" });
    expect(parseStats(nbaHome, { statistics: [] }, "basketball")).toEqual([]); expect(parseStats({ statistics: [{ name: "savePct", displayValue: ".862" }, { name: "saves", displayValue: "25" }] }, { statistics: [{ name: "savePct", displayValue: ".900" }, { name: "saves", displayValue: "x" }] }, "hockey").map((x) => `${x.label} ${x.home}`)).toEqual(["Fangquote 86,2 %"]);
    const so = parseStats({ statistics: [{ name: "possessionPct", displayValue: "42.9" }, { name: "wonCorners", displayValue: "3" }] }, { statistics: [{ name: "possessionPct", displayValue: "57.1" }, { name: "wonCorners", displayValue: "6" }] }, "soccer");
    expect(so.map((x) => `${x.label} ${x.home}:${x.away}`)).toEqual(["Ballbesitz 42,9 %:57,1 %", "Ecken 3:6"]);
  });
});

describe("Spielzustand je Sportart (V02)", () => {
  it("Basketball: Viertel und Restzeit, Halbzeit, Ende eines Viertels, Verlängerung", () => {
    expect(evStatus("basketball", { state: "in", clock: "6:59", period: 2, sname: "STATUS_IN_PROGRESS" })).toEqual({ state: "live", seg: "2. Viertel", clock: "6:59" });
    expect(evStatus("basketball", { state: "in", clock: "0:00", period: 2, sname: "STATUS_HALFTIME" })).toEqual({ state: "pause", seg: "Halbzeit" });
    expect(evStatus("basketball", { state: "in", clock: "0:00", period: 3, sname: "STATUS_END_PERIOD" })).toEqual({ state: "pause", seg: "Ende 3. Viertel" });
    expect(segment("basketball", 5)).toBe("Verlängerung"); expect(segment("basketball", 6)).toBe("2. Verlängerung"); expect(segment("eishockey", 4)).toBe("Verlängerung"); expect(segment("eishockey", 5)).toBe("2. Verlängerung"); expect(segment("eishockey", 5, true)).toBe("Penaltyschießen"); expect(segment("mma", 2)).toBe("Runde 2"); expect(segment("tennis", 3)).toBe("3. Satz"); expect(segment("esport", 2)).toBeUndefined();
  });
  it("Fußball: Minute, Halbzeit, verlegt, abgesagt, nach Verlängerung und Elfmeterschießen", () => {
    expect(evStatus("fussball", { state: "in", clock: "63'", period: 2, sname: "STATUS_SECOND_HALF" })).toEqual({ state: "live", clock: "63'", seg: undefined });
    expect(evStatus("fussball", { state: "in", clock: "45'", sname: "STATUS_HALFTIME", detail: "HT" }).state).toBe("pause");
    expect(evStatus("fussball", { state: "post", sname: "STATUS_POSTPONED" })).toEqual({ state: "verlegt" }); expect(evStatus("fussball", { state: "pre", sname: "STATUS_CANCELED" })).toEqual({ state: "abgesagt" });
    expect(evStatus("fussball", { state: "post", sname: "STATUS_FINAL_AET" }).end).toBe("n. V."); expect(evStatus("fussball", { state: "post", sname: "STATUS_FINAL_PEN" }).end).toBe("n. E.");
    expect(evStatus("fussball", { state: "post", sname: "STATUS_FULL_TIME", detail: "FT" })).toEqual({ state: "post", end: undefined });
  });
  it("Eishockey: Final/OT und Final/SO; eine verstrichene Anstoßzeit macht nichts live", () => {
    expect(evStatus("eishockey", { state: "post", sname: "STATUS_FINAL", detail: "Final/OT" }).end).toBe("n. V."); expect(evStatus("eishockey", { state: "post", sname: "STATUS_FINAL", detail: "Final/SO" }).end).toBe("n. P.");
    expect(evStatus("eishockey", { state: "pre" })).toEqual({ state: "pre" });
  });
  it("Abschnittstabelle aus der Quelle: Viertel, Drittel mit Verlängerung", () => {
    expect(teamResult("basketball", { home: [20, 13], away: [26, 7] })!.periods.map((p) => p.label)).toEqual(["1. Viertel", "2. Viertel"]);
    const h = teamResult("eishockey", { home: [1, 0, 1, 0, 1], away: [1, 1, 0, 0, 0] }, true)!; expect(h.periods.map((p) => p.kind)).toEqual(["reg", "reg", "reg", "ot", "so"]); expect(regulation(h)).toEqual({ a: 2, b: 2 });
    // Ohne Meldung der Quelle ist der fünfte Abschnitt eine zweite Verlängerung (Playoffs), kein Penaltyschießen.
    expect(teamResult("eishockey", { home: [1, 0, 1, 0, 1], away: [1, 1, 0, 0, 0] })!.periods.map((p) => [p.label, p.kind])).toEqual([["1. Drittel", "reg"], ["2. Drittel", "reg"], ["3. Drittel", "reg"], ["Verl.", "ot"], ["2. Verl.", "ot"]]);
    expect(teamResult("basketball", undefined)).toBeNull(); expect(teamResult("basketball", { home: [1], away: [1, 2] })).toBeNull(); expect(teamResult("tennis", { home: [6], away: [4] })).toBeNull();
  });
});

describe("Echte Spiele im gemeinsamen Modell", () => {
  const m = { id: "nba:401910145", slug: "nba", home: "Charlotte Hornets", away: "Gäste", kickoff: "2026-12-20T00:00:00Z", league: "NBA", country: "Basketball", state: "in" as const, clock: "6:59", period: 2, sname: "STATUS_IN_PROGRESS", homeScore: 33, awayScore: 33, homeLogo: "https://a.espncdn.com/x.png", homeId: "30" };
  it("Sportart, Zustand, Stand und Link", () => {
    const e = toEv(m, "2026-12-20T00:40:00Z");
    expect(e).toMatchObject({ id: m.id, sport: "basketball", state: "live", seg: "2. Viertel", clock: "6:59", a: { name: "Charlotte Hornets", score: 33, logo: m.homeLogo }, href: "/spiel/nba%3A401910145?d=20261220", timeKind: "bestaetigt" });
    expect(sportOfSlug("nhl")).toBe("eishockey"); expect(sportOfSlug("eng.1")).toBe("fussball"); expect(sportOfSlug("unbekannt")).toBe("fussball");
  });
  it("öffentliche Vorschau ohne Wappen; vor Beginn nie ein Stand", () => {
    expect(toEv(m, "x", { logos: false }).a.logo).toBeUndefined(); const pre = toEv({ ...m, state: "pre", homeScore: 0, awayScore: 0 }, "x"); expect([pre.a.score, pre.b.score]).toEqual([null, null]);
    const noScore = toEv({ ...m, homeScore: undefined, awayScore: undefined }, "x"); expect(noScore.a.score).toBeNull(); // fehlender Stand ist kein 0:0
  });
  it("frischer Live-Stand: gilt nur als Paar, löscht nie einen vorhandenen Stand und stempelt Altes nicht als frisch", () => {
    const e = toEv(m, "2026-12-20T00:40:00Z"), halb = applyLive(e, { state: "in", clock: "2:10", period: 3, homeScore: 50, awayScore: undefined, fetchedAt: "2026-12-20T00:55:00Z", last: undefined });
    // Nur eine Seite geliefert: Phase und Uhr sind neu, der Stand bleibt das alte Paar mit der alten Abrufzeit (kein 50:33, das es nie gab).
    expect(halb).toMatchObject({ seg: "3. Viertel", clock: "2:10", a: { score: e.a.score }, b: { score: e.b.score }, asOf: "2026-12-20T00:40:00Z" });
    const f = applyLive(e, { state: "in", clock: "2:10", period: 3, homeScore: 50, awayScore: 47, fetchedAt: "2026-12-20T00:55:00Z", last: undefined });
    expect(f).toMatchObject({ seg: "3. Viertel", clock: "2:10", a: { score: 50 }, b: { score: 47 }, asOf: "2026-12-20T00:55:00Z" }); expect(applyLive(e, { state: "post", homeScore: 101, awayScore: 99, detail: "Final/OT" })).toMatchObject({ state: "post", end: "n. V.", seg: undefined, clock: undefined });
  });
  it("Live-Schnittstelle reicht Abschnitt und Abschnittsergebnisse durch", () => {
    const s = liveFrom({ id: m.id, state: "in", clock: "6:59", homeScore: 33, awayScore: 33, period: 2, sname: "STATUS_IN_PROGRESS", lines: { home: [20, 13], away: [26, 7] } });
    expect(s).toMatchObject({ period: 2, lines: { home: [20, 13] } }); expect(applyFresh([m], [s])[0]).toMatchObject({ period: 2, sname: "STATUS_IN_PROGRESS", lines: { away: [26, 7] } });
  });
});

describe("NBA-Modell an neutralem Ort (V08)", () => {
  const T = (gp: number, gf: number, ga: number) => ({ gp, gf, ga });
  it("gleiche Teams: mit Heimvorteil mehr als 50 %, neutral genau 50 %", () => {
    const h = basketball(T(30, 3300, 3300), T(30, 3300, 3300), 110), n = basketball(T(30, 3300, 3300), T(30, 3300, 3300), 110, true);
    expect(h.margin).toBeCloseTo(ADV, 6); expect(n.margin).toBeCloseTo(0, 9); expect(n.pHome).toBeCloseTo(0.5, 6); expect(n.neutral).toBe(true); expect(h.neutral).toBe(false);
  });
  it("neutral ist symmetrisch: Tausch der Seiten spiegelt die Wahrscheinlichkeit", () => {
    const a = T(30, 3500, 3200), b = T(28, 3100, 3300);
    expect(basketball(a, b, 110, true).pHome).toBeCloseTo(basketball(b, a, 110, true).pAway, 9); expect(basketball(a, b, 110).pHome).toBeGreaterThan(basketball(a, b, 110, true).pHome);
  });
});

describe("Meine Tipps: Stern, Glocke, Tipp unabhängig (F01)", () => {
  const snap = (id: string, kickoff: string | null = "2026-12-21T18:30:00Z"): Snap => ({ id, sport: "fussball", comp: "Liga", a: "Alpha", b: "Beta", kickoff, timeKind: kickoff ? "bestaetigt" : "unbekannt", href: `/spiel/${encodeURIComponent(id)}` });
  const A = snap("eng.1:1001"), B = snap("eng.1:1002", "2026-12-22T12:00:00Z");
  it("Glocke allein: Eintrag ohne Tipp, heißt 'Nur Benachrichtigungen'", () => {
    const m = toggleBell({}, A);
    expect(m[A.id]).toMatchObject({ star: false, bell: true, tipp: null }); expect(countsFor(m)).toEqual({ alle: 1, getippt: 0, glocke: 1, fav: 0 }); expect(trackLabel(m[A.id])).toBe("Nur Benachrichtigungen");
  });
  it("Stern erzeugt weder Glocke noch Tipp", () => { const m = toggleStar({}, A); expect(m[A.id]).toMatchObject({ star: true, bell: false, tipp: null }); expect(countsFor(m)).toEqual({ alle: 1, getippt: 0, glocke: 0, fav: 1 }); });
  it("Tipp nur über die ausdrückliche Auswahl; getippte Events sind nie bloße Erinnerung", () => {
    let m = toggleBell({}, A); m = setTipp(m, A, "Heimsieg");
    expect(listFor(m, "getippt")).toHaveLength(1); expect(listFor(m, "glocke")).toHaveLength(0); expect(listFor(m, "alle")).toHaveLength(1); expect(trackLabel(m[A.id])).toBe("Dein Tipp: Heimsieg");
  });
  it("Glocke aus: reine Erinnerung verschwindet, Stern und Tipp bleiben", () => {
    expect(toggleBell(toggleBell({}, A), A)).toEqual({});
    let m = setTipp(toggleStar(toggleBell({}, A), A), A, "Remis"); m = toggleBell(m, A);
    expect(m[A.id]).toMatchObject({ star: true, bell: false, tipp: "Remis" });
  });
  it("Stern entfernen löscht weder Tipp noch Glocke", () => { let m = setTipp(toggleBell(toggleStar({}, A), A), A, "Heimsieg"); m = toggleStar(m, A); expect(m[A.id]).toMatchObject({ star: false, bell: true, tipp: "Heimsieg" }); });
  it("jedes Event steht in jeder Liste nur einmal, sortiert nach Beginn, nach Tagen gruppiert", () => {
    let m: TrackMap = toggleStar(toggleBell({}, B), B); m = toggleBell(m, A); m = toggleBell(m, snap("demo:f6", null));
    expect(listFor(m, "alle").map((t) => t.snap.id)).toEqual([A.id, B.id, "demo:f6"]);
    expect(groupByDay(listFor(m, "alle"), (i) => i.slice(0, 10)).map((g) => `${g.key}:${g.items.length}`)).toEqual(["2026-12-21:1", "2026-12-22:1", "offen:1"]);
  });
  it("übersteht Neuladen und verwirft Unsinn", () => {
    const m = setTipp(toggleBell({}, A), A, "Heimsieg");
    expect(parseTrack(JSON.stringify(m))).toEqual(m); expect(parseTrack("kaputt")).toEqual({}); expect(parseTrack("[]")).toEqual({}); expect(parseTrack(null)).toEqual({});
    expect(parseTrack(JSON.stringify({ x: { star: true, snap: { ...A, href: "https://boese.example" } }, y: { bell: true, snap: { ...A, id: "<script>" } }, z: { star: false, bell: false, tipp: null, snap: A } }))).toEqual({});
    expect(toggleBell({}, { ...A, href: "javascript:alert(1)" })).toEqual({}); expect(parseTrack(JSON.stringify({ a: { bell: true, snap: snap("demo:f6", null) } }))["demo:f6"].snap.demo).toBe(true);
  });
  it("volle Liste: Tipps bleiben immer erhalten", () => {
    let m: TrackMap = setTipp({}, snap("eng.1:5000"), "Heimsieg", "2020-01-01T00:00:00.000Z");
    for (let i = 0; i < MAX_TRACK + 5; i++) m = toggleBell(m, snap(`eng.1:${6000 + i}`), new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString());
    expect(Object.keys(m)).toHaveLength(MAX_TRACK); expect(m["eng.1:5000"].tipp).toBe("Heimsieg"); expect(m[`eng.1:${6000 + MAX_TRACK + 4}`]).toBeTruthy(); expect(m["eng.1:6000"]).toBeUndefined();
  });
  it("frühere Merkliste wird einmalig als Stern übernommen", () => {
    const m = migrateMerk(toggleBell({}, A), [{ id: A.id, title: "Alpha – Beta", kickoff: A.kickoff! }, { id: "nba:2002", title: "Hornets – Nets", kickoff: "2026-12-23T00:00:00Z" }, { id: "kaputt", title: "x", kickoff: "y" }], (s) => (s === "nba" ? "basketball" : "fussball"));
    expect(m[A.id]).toMatchObject({ bell: true, star: false }); expect(m["nba:2002"]).toMatchObject({ star: true, bell: false, snap: { sport: "basketball", a: "Hornets", b: "Nets" } }); expect(Object.keys(m)).toHaveLength(2);
  });
});

describe("Kampfabend: Erinnerung und Rundenwertung (F06, F07)", () => {
  const card = () => buildDemo(new Date("2026-12-20T18:00:00Z")).card;
  it("Erinnerung hängt am Vorkampf nach aktueller Reihenfolge", () => {
    const c = card(), r = reminderFor(c, "demo:f6");
    expect(previousBout(c, "demo:f6")!.id).toBe("demo:f5"); expect(r).toMatchObject({ kind: "ok", exact: false }); // Vorkampf "im Anschluss": kein bestätigter Zeitpunkt
  });
  it("Absage des Vorkampfs: neu zuordnen", () => {
    const c = card().map((b): Bout => (b.id === "demo:f5" ? { ...b, status: "abgesagt" } : b));
    expect(previousBout(c, "demo:f6")!.id).toBe("demo:f4"); expect(reminderFor(c, "demo:f6")).toMatchObject({ kind: "grenze" }); // der neue Vorkampf läuft schon
  });
  it("erster Kampf und laufende Kämpfe: Grenze nennen statt Beginn erfinden", () => { const c = card(); expect(reminderFor(c, "demo:f1").kind).toBe("grenze"); expect(reminderFor(c.map((b) => ({ ...b, status: "pre" as const })), "demo:f1")).toMatchObject({ kind: "grenze" }); expect(reminderFor(c, "demo:f5").kind).toBe("grenze"); expect(reminderFor(c, "gibtsnicht").kind).toBe("grenze"); });
  it("Meldung genau einmal je gemerktem Kampf, auch nach Umstellung", () => {
    const c = card(), bells = new Set(["demo:f6"]);
    expect(dueOnStart(c, "demo:f5", bells, new Set()).map((x) => x.bout.id)).toEqual(["demo:f6"]); expect(dueOnStart(c, "demo:f5", bells, new Set(["demo:f6"]))).toEqual([]);
    expect(dueOnStart(c, "demo:f4", bells, new Set())).toEqual([]); expect(dueOnStart(c, "demo:f5", new Set(), new Set())).toEqual([]);
  });
  it("Rundenwertung: nur ausgetragene Runden, fixiert ist fixiert", () => {
    const live = card()[3].result, done = card()[1].result; // Kampf 4: Runde 2 läuft, also eine gewertete Runde
    let c = callRound(emptyCard(), 0, "a", live); c = callRound(c, 1, "b", live); // Runde 2 läuft noch: kein Eintrag
    expect(c.calls).toEqual(["a"]); expect(cardTotals(c, live)).toEqual({ a: 10, b: 9, scored: 1 });
    let d = callRound(callRound(callRound(emptyCard(), 0, "a", done), 1, "b", done), 2, "even", done); expect(cardTotals(d, done)).toEqual({ a: 29, b: 29, scored: 3 });
    d = lockCard(d); expect(callRound(d, 0, "b", done)).toBe(d); expect(parseCard(JSON.parse(JSON.stringify(d)))).toEqual(d); expect(parseCard("x")).toEqual(emptyCard()); expect(parseCard({ calls: ["a", "quatsch"], locked: 1 })).toEqual({ calls: ["a", null], locked: false });
    expect(cardTotals(callRound(emptyCard(), 0, "a", { kind: "kampf", rounds: 8, method: "abbruch", round: 4 }), { kind: "kampf", rounds: 8, method: "abbruch", round: 4 }).scored).toBe(1);
    expect(callRound(emptyCard(), 3, "a", { kind: "kampf", rounds: 8, method: "abbruch", round: 4 }).calls).toEqual([]); // Abbruchrunde 4 wird nicht gewertet
  });
});

describe("Was habe ich verpasst?", () => {
  const names: [string, string] = ["Nordstadt", "Hafenstadt"], evs = [{ min: "23'", label: "Tor", side: "away" as const }, { min: "57'", label: "Tor", side: "home" as const, player: "Brandt" }, { min: "66'", label: "Tor", side: "home" as const, player: "Yilmaz" }];
  const at52 = seenOf({ state: "live", a: 0, b: 1, names, events: evs.slice(0, 1) }, "2026-12-20T18:52:00Z");
  it("zeigt genau die Ereignisse seit dem letzten Besuch", () => {
    const c = changesSince(at52, { state: "live", a: 2, b: 1, names, events: evs });
    expect(c.map((x) => `${x.t} ${x.text}`)).toEqual(["57' Tor Nordstadt · Brandt", "66' Tor Nordstadt · Yilmaz"]);
  });
  it("ohne Ereignisliste: beobachtete Standänderung und Statuswechsel", () => {
    expect(changesSince(seenOf({ state: "live", a: 50, b: 48, names }, "x"), { state: "post", a: 99, b: 94, names }).map((x) => x.text)).toEqual(["Stand von 50:48 auf 99:94", "Beendet · Endstand 99:94"]);
    expect(changesSince(seenOf({ state: "pre", a: null, b: null, names }, "x"), { state: "live", a: 0, b: 0, names })[0].text).toBe("Stand jetzt 0:0");
  });
  it("zurückgenommenes Tor wird als Korrektur gemeldet", () => { const c = changesSince(seenOf({ state: "live", a: 2, b: 1, names, events: evs }, "x"), { state: "live", a: 1, b: 1, names, events: evs.slice(0, 2) }); expect(c).toHaveLength(1); expect(c[0].kind).toBe("korrektur"); });
  it("erster Besuch: keine Änderungen, aber eine belegte Zusammenfassung", () => {
    expect(changesSince(null, { state: "live", a: 2, b: 1, names })).toEqual([]); expect(firstSummary({ state: "live", a: 2, b: 1, names })).toBe("Läuft · Nordstadt führt 2:1."); expect(firstSummary({ state: "post", a: 1, b: 1, names })).toBe("Beendet · 1:1 unentschieden.");
    // Entscheidung im Elfmeterschießen: kein "unentschieden". Sieg nach Verlängerung trägt den Zusatz der Quelle.
    expect(firstSummary({ state: "post", a: 1, b: 1, names, end: "n. E." })).toBe("Beendet · 1:1 n. E., die Entscheidung fiel danach."); expect(firstSummary({ state: "post", a: 3, b: 2, names, end: "n. V." })).toBe("Beendet · Nordstadt gewinnt 3:2 n. V.");
    expect(firstSummary({ state: "live", a: null, b: null, names })).toContain("keinen Stand"); expect(firstSummary({ state: "pre", a: null, b: null, names })).toBe("Noch nicht begonnen.");
  });
  it("Speicher bleibt klein und verwirft Unsinn", () => {
    let m: Record<string, ReturnType<typeof seenOf>> = {};
    for (let i = 0; i < MAX_SEEN + 10; i++) m = putSeen(m, `eng.1:${1000 + i}`, seenOf({ state: "pre", a: null, b: null, names }, new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString()));
    expect(Object.keys(m)).toHaveLength(MAX_SEEN); expect(m["eng.1:1000"]).toBeUndefined(); expect(parseSeen(JSON.stringify(m))).toEqual(m);
    expect(parseSeen('{"a:1":{"at":"x","state":"live"},"b:2":{"at":"2026-01-01T00:00:00Z","state":"quatsch"}}')).toEqual({}); expect(parseSeen("nö")).toEqual({});
  });
});
