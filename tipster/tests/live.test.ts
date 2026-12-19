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
import { resolveLive, liveFrom } from "../lib/live";
describe("resolveLive", () => {
  const known = new Set(["eng.1"]);
  const m = (id: string, state: "pre" | "in" | "post" = "in") => ({ id, state, clock: "12'", homeScore: 1, awayScore: 0 });
  const item = (id: string) => ({ id, kickoff: "2026-12-19T19:00:00Z" });
  it("findet ein Spiel mit Abrufzeit seiner Quelle", async () => {
    const r = await resolveLive([item("eng.1:111111")], known, async () => ({ matches: [m("eng.1:111111")], fetchedAt: "2026-12-19T20:00:05Z" }));
    expect(r.items).toEqual([{ ...liveFrom(m("eng.1:111111")), fetchedAt: "2026-12-19T20:00:05Z" }]);
    expect(r.missing).toEqual([]); expect(r.failed).toEqual([]);
  });
  it("sucht am Vortag weiter", async () => {
    const r = await resolveLive([item("eng.1:111111")], known, async (_s, d) => d === "20261218" ? { matches: [m("eng.1:111111")], fetchedAt: "x" } : { matches: [], fetchedAt: "x" });
    expect(r.items.length).toBe(1);
  });
  it("trennt nicht gefundene, fehlgeschlagene und unbekannte Ligen", async () => {
    const r = await resolveLive([item("eng.1:111111"), item("eng.1:222222"), item("xx.9:333333")], known, async () => { throw new Error("down"); });
    expect(r.items).toEqual([]); expect(r.failed.sort()).toEqual(["eng.1:111111", "eng.1:222222"]); expect(r.missing).toEqual(["xx.9:333333"]);
    const r2 = await resolveLive([item("eng.1:111111")], known, async () => ({ matches: [], fetchedAt: "x" }));
    expect(r2.missing).toEqual(["eng.1:111111"]); expect(r2.items).toEqual([]);
  });
  it("Teilausfall: ein Spiel gefunden, eines fehlt", async () => {
    const r = await resolveLive([item("eng.1:111111"), item("eng.1:222222")], known, async () => ({ matches: [m("eng.1:111111")], fetchedAt: "t" }));
    expect(r.items.map((x) => x.id)).toEqual(["eng.1:111111"]); expect(r.missing).toEqual(["eng.1:222222"]);
  });
});
