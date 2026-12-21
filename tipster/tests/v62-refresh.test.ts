import { describe, it, expect } from "vitest";
import { AUTO_MS, MAX_AUTO_PER_HOUR, inLastHour, nextAuto, updatedLabel } from "../lib/refresh";
const T = Date.parse("2026-12-20T20:00:00Z");
describe("Aktualisierung (V6.2)", () => {
  it("Text: „Vor 3 Minuten aktualisiert“ statt „Seite erstellt“", () => {
    expect(updatedLabel(T - 20e3, T)).toBe("Gerade aktualisiert");
    expect(updatedLabel(T - 60e3, T)).toBe("Vor 1 Minute aktualisiert");
    expect(updatedLabel(T - 3 * 60e3, T)).toBe("Vor 3 Minuten aktualisiert");
    expect(updatedLabel(T - 3600e3, T)).toBe("Vor 1 Stunde aktualisiert");
    expect(updatedLabel(T - 5 * 3600e3, T)).toBe("Vor 5 Stunden aktualisiert");
    expect(updatedLabel(T - 2 * 86400e3, T)).toBe("Vor 2 Tagen aktualisiert");
    expect(updatedLabel(NaN, T)).toBe("Stand unbekannt");
  });
  it("selbsttätig: live öfter als normal, nie bei verdecktem Tab, nie abgeschaltet, nie über dem Kontingent", () => {
    const base = { hidden: false, lastMs: T, nowMs: T, usedThisHour: 0 };
    expect(nextAuto({ ...base, mode: "live" })).toBe(AUTO_MS.live);
    expect(nextAuto({ ...base, mode: "normal" })).toBe(AUTO_MS.normal);
    expect(AUTO_MS.live).toBeLessThan(AUTO_MS.normal);
    expect(nextAuto({ ...base, mode: "off" })).toBeNull();
    expect(nextAuto({ ...base, mode: "live", hidden: true })).toBeNull();
    expect(nextAuto({ ...base, mode: "live", usedThisHour: MAX_AUTO_PER_HOUR })).toBeNull();
    expect(nextAuto({ ...base, mode: "live", lastMs: T - 10 * 60e3 })).toBe(0); // überfällig, z. B. nach Rückkehr in den Tab
    expect(nextAuto({ ...base, mode: "normal", lastMs: NaN })).toBeNull();
  });
  it("Kontingent zählt nur die letzte Stunde", () => {
    expect(inLastHour([T - 3700e3, T - 3500e3, T - 10e3, T + 5e3], T)).toEqual([T - 3500e3, T - 10e3]);
  });
});
