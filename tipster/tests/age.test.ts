import { describe, it, expect } from "vitest";
import { ageLabel, isStale } from "../lib/age";
const now = Date.parse("2026-12-19T12:00:00Z");
describe("ageLabel", () => {
  it("Minuten, Stunden, Tage", () => {
    expect(ageLabel("2026-12-19T11:59:40Z", now)).toBe("gerade eben");
    expect(ageLabel("2026-12-19T11:55:00Z", now)).toBe("vor 5 Min.");
    expect(ageLabel("2026-12-19T09:00:00Z", now)).toBe("vor 3 Std.");
    expect(ageLabel("2026-12-18T11:00:00Z", now)).toBe("vor 1 Tag");
    expect(ageLabel("2026-12-16T12:00:00Z", now)).toBe("vor 3 Tagen");
  });
  it("fehlend, ungültig, Zukunft", () => {
    expect(ageLabel(undefined, now)).toBe("Alter unbekannt");
    expect(ageLabel("kaputt", now)).toBe("Alter unbekannt");
    expect(ageLabel("2026-12-19T13:00:00Z", now)).toBe("Zeitstempel liegt in der Zukunft");
  });
  it("isStale: Grenze, fehlend gilt als veraltet", () => {
    expect(isStale("2026-12-19T11:30:00Z", 30, now)).toBe(false);
    expect(isStale("2026-12-19T11:29:00Z", 30, now)).toBe(true);
    expect(isStale(undefined, 30, now)).toBe(true);
  });
});
