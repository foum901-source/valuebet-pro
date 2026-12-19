import { describe, it, expect } from "vitest";
import { tally, isPick, isFixtureId, votingOpen } from "../lib/votes";
describe("Community-Abstimmung", () => {
  it("zaehlt, erkennt Host und eigene Stimme, ignoriert Ungueltiges", () => {
    const t = tally([{ pick: "H", is_host: true, mine: false }, { pick: "H", is_host: false, mine: true }, { pick: "A", is_host: false, mine: false }, { pick: "X", is_host: false, mine: false }]);
    expect(t).toEqual({ H: 2, D: 0, A: 1, n: 3, host: "H", mine: "H" });
  });
  it("leer", () => expect(tally([])).toEqual({ H: 0, D: 0, A: 0, n: 0, host: null, mine: null }));
  it("Validierung", () => {
    expect(isPick("D")).toBe(true); expect(isPick("d")).toBe(false); expect(isPick(1)).toBe(false);
    expect(isFixtureId("eng.1:401879203")).toBe(true);
    for (const x of ["eng.1", "eng.1:12", "../x:1234", "a b:1234", null, "eng.1:1234&x=1"]) expect(isFixtureId(x)).toBe(false);
  });
  it("nur vor dem Anstoss", () => {
    const now = Date.parse("2026-12-19T12:00:00Z");
    expect(votingOpen("pre", "2026-12-19T12:30:00Z", now)).toBe(true);
    expect(votingOpen("pre", "2026-12-19T11:59:00Z", now)).toBe(false);
    expect(votingOpen("in", "2026-12-19T12:30:00Z", now)).toBe(false);
  });
});
