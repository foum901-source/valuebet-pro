import { describe, it, expect } from "vitest";
import { TASKS, taskDone, creditsEarned, referralMonths } from "../lib/aufgaben";
describe("Aufgaben und Einladungen", () => {
  it("Credits nur für erfüllte Aufgaben", () => { expect(creditsEarned({})).toBe(0); expect(creditsEarned({ besuch: 1, tipp3: 2 })).toBe(1); expect(taskDone(TASKS[1], 3)).toBe(true); expect(taskDone(TASKS[1], NaN)).toBe(false); });
  it("Einladung gedeckelt und ohne Doppelvergabe", () => { expect(referralMonths(2, 0)).toBe(2); expect(referralMonths(10, 0)).toBe(6); expect(referralMonths(3, 2)).toBe(1); expect(referralMonths(1, 5)).toBe(0); expect(referralMonths(-1, 0)).toBe(0); });
});
