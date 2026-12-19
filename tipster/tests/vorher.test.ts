import { describe, it, expect } from "vitest";
import { vorherSorted, statusText } from "../lib/vorher";
describe("Vorher gesagt", () => {
  it("ordnet Heim, Remis, Auswaerts und verwirft Fremdes", () => {
    const r = vorherSorted([{ selection: "Auswärtssieg", model_prob: 0.3, status: "verloren" }, { selection: "Über 2,5", model_prob: 0.5, status: "offen" }, { selection: "Heimsieg", model_prob: 0.45, status: "gewonnen" }, { selection: "Unentschieden", model_prob: NaN as any, status: "offen" }]);
    expect(r.map((x) => x.selection)).toEqual(["Heimsieg", "Auswärtssieg"]);
  });
  it("Statustexte", () => { expect(statusText("gewonnen")).toBe("traf ein"); expect(statusText("verloren")).toBe("traf nicht ein"); expect(statusText("offen")).toBe("offen"); });
});
