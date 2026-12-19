import { describe, it, expect } from "vitest";
import { parseLiveItems, shouldPoll, liveDates, LIVE_ID } from "../lib/live";
const now = Date.parse("2026-12-19T20:00:00Z");
describe("live", () => {
  it("prüft Spiel-IDs streng", () => {
    expect(LIVE_ID.test("eng.1:123456")).toBe(true);
    for (const bad of ["eng.1:abc", "../x:1234", "eng.1:12", "eng.1:123456/../", "a b:1234", ""]) expect(LIVE_ID.test(bad)).toBe(false);
  });
  it("verwirft ungültige und doppelte Einträge und begrenzt die Anzahl", () => {
    const ok = "eng.1:123456|2026-12-19T19:00:00Z";
    expect(parseLiveItems(`${ok},${ok},bad|2026-12-19T19:00:00Z,eng.1:123457|kaputt,eng.1:123458|2030-01-01T00:00:00Z`, now)).toEqual([{ id: "eng.1:123456", kickoff: "2026-12-19T19:00:00Z" }]);
    const many = Array.from({ length: 60 }, (_, i) => `eng.1:${100000 + i}|2026-12-19T19:00:00Z`).join(",");
    expect(parseLiveItems(many, now).length).toBe(30);
    expect(parseLiveItems(null, now)).toEqual([]);
  });
  it("fragt nur laufende oder gerade fällige Spiele ab", () => {
    expect(shouldPoll("in", "2026-12-19T19:00:00Z", now)).toBe(true);
    expect(shouldPoll("pre", "2026-12-19T19:30:00Z", now)).toBe(true);
    expect(shouldPoll("pre", "2026-12-19T20:04:00Z", now)).toBe(true);
    expect(shouldPoll("pre", "2026-12-19T20:30:00Z", now)).toBe(false);
    expect(shouldPoll("pre", "2026-12-19T15:00:00Z", now)).toBe(false);
    expect(shouldPoll("post", "2026-12-19T19:00:00Z", now)).toBe(false);
    expect(shouldPoll("pre", "kaputt", now)).toBe(false);
  });
  it("liefert Anstoßtag und Vortag", () => {
    expect(liveDates("2026-12-19T00:30:00Z")).toEqual(["20261219", "20261218"]);
    expect(liveDates("kaputt")).toEqual([]);
  });
});
