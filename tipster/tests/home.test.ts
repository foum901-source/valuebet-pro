import { describe, it, expect } from "vitest";
import { matchesQuery, quickDays, groupByTime, berlinYmd } from "../lib/home";
import { parseSaved, pushRecent, toggleSaved, MAX_RECENT } from "../lib/saved";
const m = { home: "FC Bayern München", away: "Köln", league: "Bundesliga" };
describe("Suche", () => {
  it("findet ohne Groß-/Kleinschreibung und Akzente", () => { expect(matchesQuery(m, "munchen")).toBe(true); expect(matchesQuery(m, "KOLN")).toBe(true); expect(matchesQuery(m, "bundes")).toBe(true); });
  it("leer trifft alles, Unbekanntes nichts", () => { expect(matchesQuery(m, "  ")).toBe(true); expect(matchesQuery(m, "arsenal")).toBe(false); });
});
describe("Schnellfilter", () => {
  it("Mittwoch: Wochenende ist Sa+So", () => { expect(quickDays("wochenende", new Date("2026-12-16T12:00:00Z"))).toEqual(["20261219", "20261220"]); });
  it("Samstag: heute und morgen, Sonntag: nur heute", () => { expect(quickDays("wochenende", new Date("2026-12-19T12:00:00Z"))).toEqual(["20261219", "20261220"]); expect(quickDays("wochenende", new Date("2026-12-20T12:00:00Z"))).toEqual(["20261220"]); });
  it("heute und morgen", () => { const n = new Date("2026-12-19T12:00:00Z"); expect(quickDays("heute", n)).toEqual(["20261219"]); expect(quickDays("morgen", n)).toEqual(["20261220"]); });
  it("rechnet nach Berliner Zeit", () => { expect(berlinYmd(new Date("2026-12-19T23:30:00Z"))).toBe("20261220"); });
});
describe("Gruppierung nach Uhrzeit", () => {
  it("sortiert und fasst gleiche Zeit zusammen, ungültige ans Ende", () => {
    const g = groupByTime([{ kickoff: "2026-12-19T17:30:00Z" }, { kickoff: "kaputt" }, { kickoff: "2026-12-19T14:30:00Z" }, { kickoff: "2026-12-19T14:30:00Z" }]);
    expect(g.map((x) => [x.label, x.matches.length])).toEqual([["15:30", 2], ["18:30", 1], ["Zeit unbekannt", 1]]);
  });
});
describe("Gemerkte Spiele", () => {
  const a = { id: "ger.1:123", title: "A – B", kickoff: "2026-12-19T14:30:00Z" };
  it("verwirft Ungültiges beim Lesen", () => { expect(parseSaved("kein json", 5)).toEqual([]); expect(parseSaved(JSON.stringify([a, { id: "x", title: "t", kickoff: "2026-01-01" }, a]), 5)).toEqual([a]); });
  it("zuletzt angesehen: neuester zuerst, keine Doppelten, Obergrenze", () => {
    let l = [] as ReturnType<typeof parseSaved>;
    for (let i = 0; i < 12; i++) l = pushRecent(l, { ...a, id: `ger.1:${i}` });
    l = pushRecent(l, { ...a, id: "ger.1:5" });
    expect(l.length).toBe(MAX_RECENT); expect(l[0].id).toBe("ger.1:5"); expect(new Set(l.map((x) => x.id)).size).toBe(l.length);
  });
  it("Merkliste schaltet um und entfernt Markup", () => {
    const on = toggleSaved([], { ...a, title: "<b>X</b>" }); expect(on[0].title).toBe("bX/b"); expect(toggleSaved(on, a)).toEqual([]);
  });
});
import { validTz, ymdIn, timeIn, whenIn, shiftYmd } from "../lib/tz";
describe("Zeitzone", () => {
  it("nur echte Zeitzonen, sonst Berlin", () => { expect(validTz("Africa/Casablanca")).toBe("Africa/Casablanca"); expect(validTz("Mars/Olympus")).toBe("Europe/Berlin"); expect(validTz("<script>")).toBe("Europe/Berlin"); expect(validTz(undefined)).toBe("Europe/Berlin"); });
  it("gleicher Anstoß, andere Uhrzeit je Zeitzone", () => { const iso = "2026-12-19T12:30:00Z"; expect(timeIn(iso, "Europe/Berlin")).toBe("13:30"); expect(timeIn(iso, "Africa/Casablanca")).toBe("12:30"); });
  it("Tagesgrenze richtet sich nach der Zeitzone", () => { const d = new Date("2026-12-19T23:30:00Z"); expect(ymdIn(d, "Africa/Casablanca")).toBe("20261219"); expect(ymdIn(d, "Europe/Berlin")).toBe("20261220"); });
  it("whenIn: heute nur Uhrzeit, sonst mit Datum", () => { const now = new Date("2026-12-19T10:00:00Z"); expect(whenIn("2026-12-19T12:30:00Z", "Africa/Casablanca", now)).toBe("12:30"); expect(whenIn("2026-12-20T12:30:00Z", "Africa/Casablanca", now)).toContain("20.12."); });
  it("shiftYmd über Monatsgrenze", () => { expect(shiftYmd("20261231", 1)).toBe("20270101"); expect(shiftYmd("20270101", -1)).toBe("20261231"); });
  it("groupByTime nutzt die Zeitzone", () => { expect(groupByTime([{ kickoff: "2026-12-19T12:30:00Z" }], "Africa/Casablanca")[0].label).toBe("12:30"); });
});

import { matchDay, matchHref } from "../lib/matchLink";
describe("Spielseite und UTC-Anpfiff", () => {
  it("verlinkt auch in der zweiten Woche den richtigen UTC-Tag", () => {
    expect(matchHref({ id: "ger.1:12345", kickoff: "2027-01-02T00:30:00+01:00" })).toBe("/spiel/ger.1%3A12345?d=20270101");
    expect(matchHref({ id: "ger.1:12345", kickoff: "" })).toBe("/spiel/ger.1%3A12345");
  });
  it("akzeptiert ausschließlich echte Kalendertage", () => {
    expect(matchDay("20280229")).toBe("20280229");
    for (const bad of [null, ["20260215"], "20260229", "20261232", "20260100", "kein Tag"]) expect(matchDay(bad)).toBeUndefined();
  });
});
