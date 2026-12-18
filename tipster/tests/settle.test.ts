import { describe, it, expect } from "vitest";
import { won } from "../lib/settle";
import { factor } from "../lib/learn";
describe("Auswertung", () => {
  it("Ergebnis", () => { expect(won("Ergebnis", "Heimsieg", 2, 1)).toBe(true); expect(won("Ergebnis", "Unentschieden", 1, 1)).toBe(true); expect(won("Ergebnis", "Auswärtssieg", 2, 1)).toBe(false); });
  it("Beide treffen", () => { expect(won("Beide treffen", "Ja", 1, 1)).toBe(true); expect(won("Beide treffen", "Nein", 2, 0)).toBe(true); expect(won("Beide treffen", "Nein", 1, 1)).toBe(false); });
  it("Doppelte Chance", () => { expect(won("Doppelte Chance", "1X", 1, 1)).toBe(true); expect(won("Doppelte Chance", "12", 1, 1)).toBe(false); expect(won("Doppelte Chance", "X2", 0, 1)).toBe(true); });
  it("Tore", () => { expect(won("Tore", "Über 2.5", 2, 1)).toBe(true); expect(won("Tore", "Unter 2.5", 2, 1)).toBe(false); expect(won("Tore", "Unter 3.5", 2, 1)).toBe(true); });
  it("unbekannter Markt bleibt offen", () => expect(won("Ecken", "Über 9.5", 1, 1)).toBeNull());
});
describe("Lernfaktor", () => {
  it("ohne Daten keine Korrektur", () => expect(factor([], "Tore", "eng.1")).toBe(1));
  it("wenig Daten, kleine Korrektur", () => { const f = factor([{ market: "Tore", league: "eng.1", n: 3, erwartet: 0.6, tatsaechlich: 0.3, einheiten_gewinn: 0 }], "Tore", "eng.1"); expect(f).toBeLessThan(1); expect(f).toBeGreaterThan(0.95); });
  it("viele Daten, maximal minus 20 Prozent", () => { const f = factor([{ market: "Tore", league: "eng.1", n: 3000, erwartet: 0.6, tatsaechlich: 0.1, einheiten_gewinn: 0 }], "Tore", "eng.1"); expect(f).toBeGreaterThanOrEqual(0.8); expect(f).toBeLessThan(0.81); });
});
import { deviceLabel } from "../lib/auth";
describe("Gerätename", () => { it("erkennt iPad", () => expect(deviceLabel("Mozilla/5.0 (iPad; CPU OS 18_0)")).toBe("iPad")); it("unbekannt", () => expect(deviceLabel(null)).toBe("Unbekanntes Gerät")); });
