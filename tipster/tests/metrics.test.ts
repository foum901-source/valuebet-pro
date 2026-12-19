import { describe, it, expect } from "vitest";
import { brier, logLoss, wilson, buckets, summarize, MIN_N } from "../lib/metrics";
describe("Gütemaße", () => {
  it("Brier: perfekt 0, Münzwurf 0,25, komplett falsch 1", () => {
    expect(brier([{ p: 1, hit: true }, { p: 0, hit: false }])).toBe(0);
    expect(brier([{ p: 0.5, hit: true }, { p: 0.5, hit: false }])).toBeCloseTo(0.25);
    expect(brier([{ p: 0, hit: true }])).toBe(1);
  });
  it("leere Eingabe ergibt null statt NaN", () => { expect(brier([])).toBeNull(); expect(logLoss([])).toBeNull(); expect(wilson(0, 0)).toBeNull(); expect(summarize([]).skill).toBeNull(); });
  it("Log-Loss: 0,5 ergibt ln 2, Grenzwerte bleiben endlich", () => {
    expect(logLoss([{ p: 0.5, hit: true }])).toBeCloseTo(Math.LN2);
    expect(Number.isFinite(logLoss([{ p: 0, hit: true }, { p: 1, hit: false }])!)).toBe(true);
  });
  it("Wilson: 5 von 10 ungefähr 0,237 bis 0,763, Randfälle bleiben in 0..1", () => {
    const [a, b] = wilson(5, 10)!; expect(a).toBeCloseTo(0.237, 2); expect(b).toBeCloseTo(0.763, 2);
    const [l, h] = wilson(10, 10)!; expect(h).toBeLessThanOrEqual(1); expect(l).toBeGreaterThan(0.6);
  });
  it("Stufen: 0,1 gehört in 10–20 %, 1,0 in die oberste Stufe, nichts geht verloren", () => {
    const o = [0, 0.05, 0.1, 0.55, 0.99, 1].map((p) => ({ p, hit: p > 0.5 }));
    const bs = buckets(o); expect(bs.reduce((s, x) => s + x.n, 0)).toBe(o.length);
    expect(bs.find((x) => Math.abs(x.von - 0.1) < 1e-9)!.n).toBe(1);
    expect(bs[bs.length - 1].n).toBe(2);
  });
  it("Zusammenfassung: Skill positiv bei informativen, negativ bei irreführenden Vorhersagen", () => {
    const gut = Array.from({ length: 40 }, (_, i) => ({ p: i % 2 ? 0.8 : 0.2, hit: i % 2 === 1 }));
    const schlecht = gut.map((x) => ({ p: 1 - x.p, hit: x.hit }));
    expect(summarize(gut).skill!).toBeGreaterThan(0.5); expect(summarize(schlecht).skill!).toBeLessThan(0);
  });
  it("zu wenig Daten werden als nicht ausreichend markiert", () => { expect(summarize(Array.from({ length: MIN_N - 1 }, () => ({ p: 0.6, hit: true }))).ausreichend).toBe(false); expect(summarize(Array.from({ length: MIN_N }, () => ({ p: 0.6, hit: true }))).ausreichend).toBe(true); });
});
