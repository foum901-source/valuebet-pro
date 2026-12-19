import { describe, it, expect } from "vitest";
import { unlocked, PASS_REWARDS, PASS_ACTIVE } from "../lib/pass";
describe("Pass", () => {
  it("inaktiv und ohne Geldwert-Belohnungen", () => { expect(PASS_ACTIVE).toBe(false); expect(PASS_REWARDS.some((r) => /gutschein|euro|€|paysafe/i.test(r.name))).toBe(false); });
  it("Pass-Pfad nur mit Pass", () => { expect(unlocked(6, false).every((r) => r.track === "free")).toBe(true); expect(unlocked(6, true).some((r) => r.track === "pass")).toBe(true); expect(unlocked(1, true)).toEqual([]); });
});
