import { describe, it, expect } from "vitest";
import { applyFilter, blocksByComp, blocksByTime, counts, isStale, lead, matchesQ, monogram, nextConfirmed, pickSelection, timeLabel, winner, type Ev } from "../lib/sport";
import { afterOvertime, cardSum, completedRounds, fightOutcome, officialFinal, ranked, regulation, seriesDecided, seriesScore, setDone, setsWon, type FightResult, type RankResult, type SeriesResult, type TeamResult, type TennisResult } from "../lib/result";
import { evaluateThesis, type Thesis } from "../lib/thesis";
import { buildDemo, isDemoId, scoreFrom, sinceMinute } from "../lib/demo";
import { LIVE_ID } from "../lib/live";
const T0 = Date.parse("2026-12-20T18:00:00Z"), iso = (min: number) => new Date(T0 + min * 60000).toISOString();
const ev = (p: Partial<Ev> & { id: string }): Ev => ({ sport: "fussball", comp: "Liga A", a: { name: "Alpha", score: null }, b: { name: "Beta", score: null }, state: "pre", kickoff: iso(60), timeKind: "bestaetigt", asOf: iso(0), href: `/spiel/${p.id}`, ...p });
const live = (id: string, a: number | null, b: number | null, p: Partial<Ev> = {}) => ev({ id, state: "live", a: { name: "Alpha", score: a }, b: { name: "Beta", score: b }, kickoff: iso(-30), ...p });

describe("Statusfarben (V10)", () => {
  it("Führung nur im laufenden Spiel mit zwei echten Zahlen", () => {
    expect(lead(live("l:1", 2, 1))).toBe("a"); expect(lead(live("l:2", 0, 3))).toBe("b"); expect(lead(live("l:3", 1, 1))).toBe("tie");
    expect(lead(live("l:4", 1, 0, { state: "pause" }))).toBe("a");
  });
  it("vor Beginn und nach Ende keine Siegerfarbe, fehlender Stand ist nie 0", () => {
    expect(lead(ev({ id: "l:5" }))).toBe("none"); expect(lead(ev({ id: "l:6", state: "post", a: { name: "A", score: 2 }, b: { name: "B", score: 0 } }))).toBe("none");
    expect(lead(live("l:7", 1, null))).toBe("none"); expect(lead(live("l:8", null, null))).toBe("none");
  });
  it("Sieger nach Ende nur bei ungleichem Stand", () => {
    expect(winner(ev({ id: "w:1", state: "post", a: { name: "A", score: 2 }, b: { name: "B", score: 0 } }))).toBe("a");
    expect(winner(ev({ id: "w:2", state: "post", a: { name: "A", score: 1 }, b: { name: "B", score: 1 } }))).toBeNull(); expect(winner(live("w:3", 2, 0))).toBeNull();
  });
  it("Daten verzögert: nur laufende Events mit altem Stand", () => {
    expect(isStale(live("s:1", 1, 0, { asOf: iso(-6) }), T0)).toBe(true); expect(isStale(live("s:2", 1, 0, { asOf: iso(-1) }), T0)).toBe(false);
    expect(isStale(ev({ id: "s:3", asOf: iso(-60) }), T0)).toBe(false);
  });
});

describe("Heute: Filter, Sortierung, Auswahl (D01, V01)", () => {
  const list = [ev({ id: "a:1", kickoff: iso(120) }), live("a:2", 1, 0), ev({ id: "a:3", sport: "eishockey", comp: "Eisliga", kickoff: iso(30) }), ev({ id: "a:4", state: "post", kickoff: iso(-200), a: { name: "München", score: 2 }, b: { name: "Köln", score: 2 } }), ev({ id: "a:5", sport: "mma", comp: "Arena", kickoff: null, timeKind: "anschluss" }), ev({ id: "a:6", state: "verlegt", kickoff: iso(10) })];
  const none = { followed: new Set<string>() };
  it("Sportfilter, Live und Favoriten wirken zusammen", () => {
    expect(applyFilter(list, { sport: "eishockey", view: "alle", q: "", ...none }).map((e) => e.id)).toEqual(["a:3"]);
    expect(applyFilter(list, { sport: "alle", view: "live", q: "", ...none }).map((e) => e.id)).toEqual(["a:2"]);
    expect(applyFilter(list, { sport: "alle", view: "fav", q: "", followed: new Set(["a:1"]), teams: new Set(["Köln"]) }).map((e) => e.id)).toEqual(["a:1", "a:4"]);
    expect(applyFilter(list, { sport: "fussball", view: "live", q: "", ...none })).toHaveLength(1);
  });
  it("Suche ohne Akzente und Umlaute", () => { expect(matchesQ(list[3], "munchen")).toBe(true); expect(matchesQ(list[3], "KOLN")).toBe(true); expect(matchesQ(list[3], "liga a")).toBe(true); expect(matchesQ(list[3], "arsenal")).toBe(false); expect(matchesQ(list[3], "  ")).toBe(true); });
  it("Nach Uhrzeit: läuft, kommt, beendet, verlegt; offene Zeiten am Ende", () => {
    const b = blocksByTime(list);
    expect(b.map((x) => x.key)).toEqual(["live", "pre", "post", "off"]); expect(b[1].items.map((e) => e.id)).toEqual(["a:3", "a:1", "a:5"]);
  });
  it("Nach Liga: dieselben Events, gemerkte Wettbewerbe zuerst, Live oben", () => {
    const b = blocksByComp(list);
    expect(b.flatMap((x) => x.items).map((e) => e.id).sort()).toEqual(list.map((e) => e.id).sort()); expect(b[0].label).toBe("Liga A"); expect(b[0].items[0].id).toBe("a:2");
    expect(blocksByComp(list.map((e) => ({ ...e, slug: e.comp })), new Set(["Arena"]))[0].label).toBe("Arena");
  });
  it("Zähler für Titel und Filter", () => { const c = counts(list, { followed: new Set(["a:1"]) }); expect(c.all).toBe(6); expect(c.live).toBe(1); expect(c.fav).toBe(1); expect(c.bySport.fussball).toBe(4); expect(c.bySport.tennis).toBe(0); });
  it("nächster bestätigter Start zählt keine geschätzten oder offenen Zeiten", () => { expect(nextConfirmed(list, T0)!.id).toBe("a:3"); expect(nextConfirmed([list[4]], T0)).toBeNull(); });
  it("ein Datenupdate wechselt die Auswahl nie", () => {
    const f = new Set<string>();
    expect(pickSelection(list, "a:4", f, T0)).toBe("a:4"); // gewählt bleibt gewählt, auch wenn etwas anderes live ist
    expect(pickSelection(list, null, f, T0)).toBe("a:2"); // sonst das laufende Event
    const noLive = list.filter((e) => e.id !== "a:2");
    expect(pickSelection(noLive, null, new Set(["a:1"]), T0)).toBe("a:1"); // dann das nächste gemerkte
    expect(pickSelection(noLive, null, f, T0)).toBe("a:3"); // dann der nächste bestätigte Termin
    expect(pickSelection(noLive, "weg:1", f, T0)).toBe("a:3"); expect(pickSelection([], "a:1", f, T0)).toBeNull();
  });
  it("Zeitspalte: geschätzt, im Anschluss und offen sind nie eine feste Uhrzeit", () => {
    const fmt = () => "20:15";
    expect(timeLabel(list[0], fmt)).toEqual({ main: "20:15", sub: "" }); expect(timeLabel(ev({ id: "t:1", timeKind: "geschaetzt" }), fmt)).toEqual({ main: "20:15", sub: "geschätzt" });
    expect(timeLabel(list[4], fmt).sub).toBe("im Anschluss"); expect(timeLabel(ev({ id: "t:2", kickoff: null, timeKind: "unbekannt" }), fmt).main).toBe("Offen");
    expect(timeLabel(live("t:3", 1, 0, { clock: "63'" }), fmt)).toEqual({ main: "63'", sub: "Live" }); expect(timeLabel(live("t:4", 50, 48, { seg: "2. Viertel", clock: "6:59" }), fmt)).toEqual({ main: "6:59", sub: "2. Viertel" });
    expect(timeLabel(live("t:5", 1, 1, { state: "pause", seg: "Halbzeit" }), fmt)).toEqual({ main: "Pause", sub: "Halbzeit" }); expect(timeLabel(list[5], fmt).main).toBe("Verlegt");
  });
  it("Monogramm: zwei Buchstaben, Vereinskürzel übersprungen, nie leer", () => {
    expect(monogram("FC Bayern München").text).toBe("BM"); expect(monogram("Nordstadt").text).toBe("NO"); expect(monogram("1. FC Köln").text).toBe("KÖ"); expect(monogram("").text).toBe("?");
    // gleicher Name, gleicher Ton (auch bei anderer Schreibweise der Groß- und Kleinbuchstaben nicht zufällig); der Ton liegt immer in 0 bis 3
    const tones = ["Nordstadt", "Hafenstadt", "Südkap", "Bergwerk", "Seestadt", "Waldau"].map((n) => monogram(n).tone);
    expect(tones.every((t) => [0, 1, 2, 3].includes(t))).toBe(true); expect(new Set(tones).size).toBeGreaterThan(1); expect(monogram("FC Bayern München").tone).toBe(monogram("FC Bayern München").tone);
  });
});

describe("Sportartspezifische Ergebnisse (Abnahme C)", () => {
  it("Eishockey: 2:2 nach 60 Minuten, 3:2 nach Penaltyschießen; reguläre Zeit bleibt 2:2", () => {
    const r: TeamResult = { kind: "team", periods: [{ label: "1", a: 1, b: 1, kind: "reg" }, { label: "2", a: 0, b: 1, kind: "reg" }, { label: "3", a: 1, b: 0, kind: "reg" }, { label: "V", a: 0, b: 0, kind: "ot" }, { label: "P", a: 1, b: 0, kind: "so" }] };
    expect(regulation(r)).toEqual({ a: 2, b: 2 }); expect(afterOvertime(r)).toEqual({ a: 2, b: 2 }); expect(officialFinal(r, "eishockey")).toEqual({ score: { a: 3, b: 2 }, suffix: "n. P." });
    const t: Thesis = { id: "x", author: "c", text: "Nach 60 Minuten steht es unentschieden.", kind: "pruefbar", metric: "diff_reg", op: "==", value: 0, publishedAt: iso(-300) }, reg = regulation(r)!;
    expect(evaluateThesis(t, { diff_reg: reg.a - reg.b }, iso(-200)).status).toBe("eingetroffen");
  });
  it("Basketball: 88:88 nach vier Vierteln, 99:94 nach Verlängerung, Abschnitte bleiben einzeln", () => {
    const r: TeamResult = { kind: "team", periods: [{ label: "1", a: 22, b: 19, kind: "reg" }, { label: "2", a: 20, b: 24, kind: "reg" }, { label: "3", a: 25, b: 23, kind: "reg" }, { label: "4", a: 21, b: 22, kind: "reg" }, { label: "V", a: 11, b: 6, kind: "ot" }] };
    expect(regulation(r)).toEqual({ a: 88, b: 88 }); expect(officialFinal(r, "basketball")).toEqual({ score: { a: 99, b: 94 }, suffix: "n. V." }); expect(r.periods[4]).toMatchObject({ a: 11, b: 6, kind: "ot" });
  });
  it("Fußball: Elfmeterschießen zählt nicht zum Ergebnis; fehlender Abschnitt ist kein 0:0", () => {
    const r: TeamResult = { kind: "team", periods: [{ label: "1", a: 1, b: 0, kind: "reg" }, { label: "2", a: 0, b: 1, kind: "reg" }, { label: "V", a: 0, b: 0, kind: "ot" }, { label: "E", a: 4, b: 3, kind: "so" }] };
    expect(officialFinal(r, "fussball")).toEqual({ score: { a: 1, b: 1 }, suffix: "n. E. (4:3)" });
    expect(regulation({ kind: "team", periods: [{ label: "1", a: 1, b: 0, kind: "reg" }, { label: "2", a: null, b: null, kind: "reg" }] })).toBeNull(); expect(officialFinal({ kind: "team", periods: [] }, "fussball")).toBeNull();
  });
  it("Tennis: Aufgabe bei 6:4, 2:3 lässt das Teilergebnis stehen und erfindet keinen Satz", () => {
    const r: TennisResult = { kind: "tennis", sets: [{ a: 6, b: 4 }, { a: 2, b: 3 }], end: "aufgabe", retired: "b" };
    expect(setsWon(r)).toEqual({ a: 1, b: 0 }); expect(r.sets).toHaveLength(2); expect(r.sets[1]).toEqual({ a: 2, b: 3 });
    expect(setDone({ a: 7, b: 6 })).toBe(true); expect(setDone({ a: 7, b: 5 })).toBe(true); expect(setDone({ a: 6, b: 5 })).toBe(false); expect(setDone({ a: 5, b: 3 })).toBe(false);
  });
  it("E-Sport: bei 2:0 im Best of three bleibt Map drei ungespielt", () => {
    const r: SeriesResult = { kind: "serie", bestOf: 3, maps: [{ name: "A", a: 13, b: 8, state: "post" }, { name: "B", a: 13, b: 11, state: "post" }, { name: "C", a: null, b: null, state: "offen" }] };
    expect(seriesScore(r)).toEqual({ a: 2, b: 0 }); expect(seriesDecided(r)).toBe(true); expect(r.maps[2]).toMatchObject({ a: null, b: null, state: "offen" });
    expect(seriesScore({ ...r, maps: [r.maps[0], { name: "B", a: 7, b: 5, state: "live" }, r.maps[2]] })).toEqual({ a: 1, b: 0 }); // laufende Map zählt noch nicht
  });
  it("Rangliste mit vielen Teilnehmern: Turnierregeln, geteilte Plätze, fehlender Stand ist nie null Punkte", () => {
    const r: RankResult = { kind: "rangliste", rules: ["total", "wins", "elims"], rows: [{ name: "C", games: [1], wins: 0, elims: 3, total: 40 }, { name: "A", games: [1], wins: 1, elims: 9, total: 76 }, { name: "B", games: [1], wins: 1, elims: 12, total: 76 }, { name: "Z", games: [null], wins: null, elims: null, total: null }, { name: "D", games: [1], wins: 0, elims: 3, total: 40 }] };
    const out = ranked(r);
    expect(out.map((x) => x.name)).toEqual(["B", "A", "C", "D", "Z"]); expect(out.map((x) => x.place)).toEqual([1, 2, 3, 3, null]); expect(out[4].total).toBeNull();
  });
  it("Boxen und MMA: nach Abbruch keine Wertung für nie ausgetragene Runden", () => {
    const stop: FightResult = { kind: "kampf", rounds: 8, method: "abbruch", round: 4, time: "1:48", winner: "a" };
    expect(completedRounds(stop)).toBe(3); expect(completedRounds({ kind: "kampf", rounds: 3, round: 2 })).toBe(1); expect(completedRounds({ kind: "kampf", rounds: 3 })).toBe(0);
    expect(completedRounds({ kind: "kampf", rounds: 3, method: "punkte", winner: "b" })).toBe(3); expect(completedRounds({ kind: "kampf", rounds: 3, method: "ko", round: 1, winner: "a" })).toBe(0);
    expect(fightOutcome(stop, "Aksoy", "Brenner")).toBe("Sieg Aksoy · Abbruch, Runde 4 (1:48)"); expect(fightOutcome({ kind: "kampf", rounds: 3, method: "no_contest", round: 2 }, "A", "B")).toBe("Ohne Wertung (No Contest)");
    expect(fightOutcome({ kind: "kampf", rounds: 3, method: "unentschieden" }, "A", "B")).toBe("Unentschieden"); expect(fightOutcome({ kind: "kampf", rounds: 3 }, "A", "B")).toBeNull();
    expect(cardSum(["a", "b", "even"])).toEqual({ a: 29, b: 29 }); expect(cardSum(["a", null])).toEqual({ a: 10, b: 9 });
  });
});

describe("Creator-Thesen (Abnahme B)", () => {
  const t: Thesis = { id: "t1", author: "Lena", text: "Nordstadt hat bis zur Pause mindestens drei Ecken.", kind: "pruefbar", metric: "ecken_h1_a", op: ">=", value: 3, publishedAt: iso(-200) };
  it("zwei Ecken bis zur Pause: nicht eingetroffen, mit Beleg", () => { const v = evaluateThesis(t, { ecken_h1_a: 2 }, iso(-85)); expect(v.status).toBe("nicht_eingetroffen"); expect(v.observed).toBe(2); expect(v.reason).toContain("2"); });
  it("ohne Eckendaten: offen", () => { expect(evaluateThesis(t, {}, iso(-85)).status).toBe("offen"); expect(evaluateThesis(t, { ecken_h1_a: null }, iso(-85)).status).toBe("offen"); });
  it("drei Ecken: eingetroffen", () => expect(evaluateThesis(t, { ecken_h1_a: 3 }, iso(-85)).status).toBe("eingetroffen"));
  it("nach Beginn veröffentlicht zählt nicht rückwirkend; ohne bestätigten Beginn gesperrt", () => {
    expect(evaluateThesis({ ...t, publishedAt: iso(-10) }, { ecken_h1_a: 5 }, iso(-85)).status).toBe("ungueltig"); expect(evaluateThesis(t, { ecken_h1_a: 5 }, null).status).toBe("offen");
  });
  it("freie Einschätzung erhält keine Wahrheitsnote", () => expect(evaluateThesis({ id: "m", author: "x", text: "Nordstadt wirkt mutig.", kind: "meinung", publishedAt: iso(-200) }, {}, iso(-85)).status).toBe("meinung"));
});

describe("Demo-Datensatz", () => {
  const d = buildDemo(new Date(T0));
  it("alle sieben Sportarten, alles als Demo markiert und nie mit echten IDs verwechselbar", () => {
    expect(new Set(d.events.map((e) => e.sport)).size).toBe(7);
    for (const e of d.events) { expect(e.demo).toBe(true); expect(isDemoId(e.id)).toBe(true); expect(LIVE_ID.test(e.id)).toBe(false); expect(e.href.startsWith("/demo/")).toBe(true); expect(d.details[e.id], e.id).toBeTruthy(); }
  });
  it("Kampfabend: sechs Kämpfe, der vierte läuft in Runde 2 von 3, die letzten zwei ohne feste Startzeit", () => {
    expect(d.card).toHaveLength(6); expect(d.card[3]).toMatchObject({ status: "live", result: { rounds: 3, round: 2 } });
    expect(d.card[4].timeKind).toBe("anschluss"); expect(d.card[5].timeKind).toBe("geschaetzt"); expect(d.card[5]).toMatchObject({ a: "Kaya", b: "Ritter", main: true });
  });
  it("Fußball: 2:1 aus der Ereignisliste, seit Minute 52 zwei Tore", () => {
    const tl = d.details["demo:fb1"].timeline!, fb = d.events.find((e) => e.id === "demo:fb1")!;
    expect(scoreFrom(tl)).toEqual({ a: 2, b: 1 }); expect([fb.a.score, fb.b.score]).toEqual([2, 1]);
    expect(sinceMinute(tl, ["Nordstadt", "Hafenstadt"], 52).map((x) => x.t)).toEqual(["57'", "66'"]); expect(sinceMinute(tl, ["Nordstadt", "Hafenstadt"], 52)[1].text).toContain("2:1");
  });
  it("zurückgenommenes Tor: Stand und Zusammenfassung ändern sich gemeinsam", () => {
    const tl = d.details["demo:fb1"].timeline!, i = tl.findIndex((e) => e.min === 66);
    expect(scoreFrom(tl, [i])).toEqual({ a: 1, b: 1 }); const s = sinceMinute(tl, ["Nordstadt", "Hafenstadt"], 52, [i]); expect(s).toHaveLength(1); expect(s[0].text).toContain("1:1");
  });
  it("MMA ohne Statistik: Gegnerinnen, Reihenfolge und Quelle da, keine erfundene Trefferquote", () => {
    const c = d.details["demo:f4"].compare!; expect(c.rows.find((r) => r.label === "Treffer pro Minute")).toMatchObject({ a: "fehlt", b: "fehlt" }); expect(d.cardInfo.source).toBeTruthy();
  });
});
