import { describe, it, expect } from "vitest";
import { FEATURES, featureById } from "../lib/features";
describe("Geplante Funktionen", () => {
  it("eindeutige Ids und Nummern, nur JA/BEDINGT-Entscheidungen ab 04", () => {
    expect(new Set(FEATURES.map((f) => f.id)).size).toBe(FEATURES.length);
    expect(FEATURES.map((f) => f.nr).sort((a, b) => a - b)).toEqual([4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  });
  it("Creator-Programm bleibt gesperrt; aktiv und Demo sind genau die gebauten Funktionen", () => {
    expect(featureById("creator-programm")?.status).toBe("gesperrt");
    const by = (st: string) => FEATURES.filter((f) => f.status === st).map((f) => f.nr).sort((a, b) => a - b);
    expect(by("aktiv")).toEqual([4, 12, 14]);
    expect(by("demo")).toEqual([6, 7, 8, 10, 16]);
    expect(by("vorbereitet")).toEqual([9, 11, 13, 15, 18, 19, 20]);
  });
  it("aktive und Demo-Funktionen sagen, was heute geht und wo; vorbereitete verlinken nichts", () => {
    for (const f of FEATURES) { const live = f.status === "aktiv" || f.status === "demo"; expect(!!f.stand && !!f.href).toBe(live); if (f.status === "demo") expect(f.href!.startsWith("/demo")).toBe(true); }
  });
  it("jede Funktion nennt, was fehlt", () => { for (const f of FEATURES) expect(f.braucht.length).toBeGreaterThan(0); });
});
