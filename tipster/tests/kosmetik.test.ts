import { describe, it, expect } from "vitest";
import { COSMETICS, buyableWithCredits } from "../lib/kosmetik";
describe("Kosmetik", () => {
  it("nur Optik, keine Geldwerte", () => { expect(COSMETICS.some((c) => /gutschein|euro|€|psn|paysafe/i.test(c.name))).toBe(false); });
  it("Credits-Kauf nur mit genug Guthaben, VIP-Artikel ohne Credit-Preis nie", () => {
    const gold = COSMETICS.find((c) => c.id === "farbe-graphit")!, vip = COSMETICS.find((c) => c.id === "abz-vip")!;
    expect(buyableWithCredits(gold, 399, false)).toBe(false); expect(buyableWithCredits(gold, 400, false)).toBe(true); expect(buyableWithCredits(vip, 99999, true)).toBe(false);
  });
});
