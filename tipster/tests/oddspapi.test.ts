import { describe, it, expect } from "vitest";
import { parseStake } from "../lib/providers/oddspapi";
const pl = (price: number) => ({ players: { "0": { active: true, price } } });
const raw = { bookmakerOdds: { stake: { markets: {
  "101": { marketActive: true, outcomes: { "101": pl(1.88), "102": pl(3.85), "103": pl(3.6) } },
  "104": { marketActive: true, outcomes: { "104": pl(1.51), "105": pl(2.38) } },
  "1010": { marketActive: true, outcomes: { "1010": pl(1.54), "1011": pl(2.37) } },
  "101902": { marketActive: true, outcomes: { "101902": pl(1.29), "101903": pl(1.27), "101904": pl(1.82) } },
  "1012": { marketActive: false, outcomes: { "1012": pl(2.31), "1013": pl(1.57) } } } } } };
describe("parseStake (echte Struktur vom 18.12.2026)", () => {
  const o = parseStake(raw);
  it("1X2, BTTS, Doppelte Chance", () => { expect(o.x12).toEqual([1.88, 3.85, 3.6]); expect(o.btts).toEqual({ yes: 1.51, no: 2.38 }); expect(o.dc?.X2).toBe(1.82); });
  it("Über/Unter 2,5 vorhanden, inaktiver Markt ignoriert", () => { expect(o.totals["2.5"]).toEqual({ over: 1.54, under: 2.37 }); expect(o.totals["3.5"]).toBeUndefined(); });
  it("leere Antwort", () => { expect(parseStake({}).x12).toBeUndefined(); });
});
