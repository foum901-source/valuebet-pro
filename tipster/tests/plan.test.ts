import { describe, it, expect } from "vitest";
import { can, featuresOf, creditsForTip, canRedeem, REWARDS, PLAN_GATING } from "../lib/plan";
describe("Plan und Credits", () => {
  it("Sperre ist aus", () => { expect(PLAN_GATING).toBe(false); expect(can("free", "marktquote")).toBe(true); });
  it("mit Sperre sieht Free keine Marktquote, Premium schon", () => { expect(can("free", "marktquote", true)).toBe(false); expect(can("premium", "marktquote", true)).toBe(true); expect(featuresOf("free")).toContain("tippspiel"); });
  it("Credits nur für richtige Tipps", () => { expect(creditsForTip(false, 9)).toBe(0); expect(creditsForTip(true, 1)).toBe(5); expect(creditsForTip(true, 3)).toBe(15); });
  it("Einlösen nur mit genug Guthaben", () => { expect(canRedeem(99, REWARDS[0])).toBe(false); expect(canRedeem(100, REWARDS[0])).toBe(true); expect(canRedeem(NaN, REWARDS[0])).toBe(false); });
});
