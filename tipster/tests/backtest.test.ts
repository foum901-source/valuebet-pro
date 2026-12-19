import { describe, it, expect } from "vitest";
import { walkForward, compare, DuplicateIdError, seasonOf, currentModel, brier3, type HistMatch, type Predictor } from "../lib/backtest";
// SYNTHETISCHE Daten: prüfen nur, dass der Test korrekt rechnet. Sie sagen nichts über echte Modellgüte.
function synth(n: number, seed = 1): HistMatch[] {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const teams = ["A", "B", "C", "D", "E", "F"], out: HistMatch[] = [];
  for (let i = 0; i < n; i++) { const h = teams[i % 6], a = teams[(i * 5 + 3) % 6]; if (h === a) continue; const d = new Date(Date.UTC(2026, 0, 1 + Math.floor(i / 3))).toISOString().slice(0, 10); out.push({ date: d, home: h, away: a, hg: Math.floor(r() * 4), ag: Math.floor(r() * 3) }); }
  return out;
}
describe("Walk-forward", () => {
  it("nutzt nur strikt frühere Tage (keine Zukunft, kein Spieltag selbst)", () => {
    const seen: number[] = []; const m = synth(200);
    const spy: Predictor = (h, x) => { expect(h.every((y) => y.date.slice(0, 10) < x.date.slice(0, 10))).toBe(true); seen.push(h.length); return { home: 0.4, draw: 0.3, away: 0.3 }; };
    expect(walkForward(m, spy, 50).length).toBeGreaterThan(50); expect(Math.min(...seen)).toBeGreaterThanOrEqual(50);
  });
  it("verwirft ungültige Vorhersagen", () => {
    expect(walkForward(synth(120), () => ({ home: 0.5, draw: 0.5, away: 0.5 }), 10)).toHaveLength(0);
    expect(walkForward(synth(120), () => null, 10)).toHaveLength(0);
  });
  it("Produktivmodell liefert gültige Wahrscheinlichkeiten", () => {
    const rows = walkForward(synth(300), currentModel, 60);
    expect(rows.length).toBeGreaterThan(100); expect(rows.every((r) => r.brier >= 0 && r.brier <= 2)).toBe(true);
  });
  it("brier3 Grenzwerte", () => { expect(brier3({ home: 1, draw: 0, away: 0 }, "home")).toBe(0); expect(brier3({ home: 1, draw: 0, away: 0 }, "away")).toBe(2); });
});
describe("Vergleich (Freigabe-Schranke)", () => {
  const mk = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => ({ date: "d", id: String(i), brier: f(i), ll: f(i) * 2 }));
  it("kleine Stichprobe: nie 'belegt'", () => expect(compare(mk(100, () => 0.6), mk(100, () => 0.5)).verdict).toBe("kein Nachweis"));
  it("großer klarer Unterschied: belegt besser", () => expect(compare(mk(400, (i) => 0.6 + (i % 2) * 0.01), mk(400, (i) => 0.5 + (i % 2) * 0.01)).verdict).toBe("v2 besser (belegt)"));
  it("Rauschen: kein Nachweis", () => expect(compare(mk(400, (i) => 0.6 + (i % 2)), mk(400, (i) => 0.6 + ((i + 1) % 2))).verdict).toBe("kein Nachweis"));
  it("klar schlechter wird erkannt", () => expect(compare(mk(400, (i) => 0.5 + (i % 2) * 0.01), mk(400, (i) => 0.6 + (i % 2) * 0.01)).verdict).toBe("v2 schlechter (belegt)"));
});

describe("Schranken (Review-Funde)", () => {
  const mk = (n: number, f: (i: number) => number, l: (i: number) => number) => Array.from({ length: n }, (_, i) => ({ date: "d", id: String(i), brier: f(i), ll: l(i) }));
  it("Brier besser, aber Log Loss gegenläufig: kein Nachweis", () => {
    expect(compare(mk(400, (i) => 0.6 + (i % 2) * 0.01, (i) => 1 + (i % 2) * 0.01), mk(400, (i) => 0.5 + (i % 2) * 0.01, (i) => 1.1 + (i % 2) * 0.01)).verdict).toBe("kein Nachweis");
  });
  it("doppelte IDs werden gemeldet", () => { const a = mk(5, () => 1, () => 1); expect(() => compare(a, [...a, a[0]])).toThrow(DuplicateIdError); });
  it("Saisongrenze im Juli", () => { expect(seasonOf("2026-06-30")).toBe(2025); expect(seasonOf("2026-07-01")).toBe(2026); });
});
