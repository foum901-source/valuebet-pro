import { describe, it, expect } from "vitest";
import { FEATURES, featureById } from "../lib/features";
describe("Geplante Funktionen", () => {
  it("eindeutige Ids und Nummern, nur JA/BEDINGT-Entscheidungen ab 04", () => {
    expect(new Set(FEATURES.map((f) => f.id)).size).toBe(FEATURES.length);
    expect(FEATURES.map((f) => f.nr).sort((a, b) => a - b)).toEqual([4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  });
  it("Creator-Programm bleibt gesperrt, alle anderen sind nur vorbereitet", () => {
    expect(featureById("creator-programm")?.status).toBe("gesperrt");
    expect(FEATURES.filter((f) => f.id !== "creator-programm").every((f) => f.status === "vorbereitet")).toBe(true);
  });
  it("jede Funktion nennt, was fehlt", () => { for (const f of FEATURES) expect(f.braucht.length).toBeGreaterThan(0); });
});
