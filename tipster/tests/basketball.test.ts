import { describe, it, expect } from "vitest";
import { basketball, phi, ADV } from "../lib/engine/basketball";
const T = (gp: number, gf: number, ga: number) => ({ gp, gf, ga });
describe("Basketball-Modell", () => {
  it("phi ist die Normalverteilung", () => { expect(phi(0)).toBeCloseTo(0.5, 6); expect(phi(1.96)).toBeCloseTo(0.975, 3); expect(phi(-1)).toBeCloseTo(1 - phi(1), 9); });
  it("gleiche Teams: nur der Heimvorteil, Summe 1", () => {
    const b = basketball(T(30, 3300, 3300), T(30, 3300, 3300), 110);
    expect(b.margin).toBeCloseTo(ADV, 6); expect(b.pHome + b.pAway).toBeCloseTo(1, 9); expect(b.pHome).toBeGreaterThan(0.5); expect(b.pHome).toBeLessThan(0.65);
  });
  it("stärkeres Team gewinnt wahrscheinlicher, auch auswärts", () => {
    const strong = T(30, 3600, 3000), weak = T(30, 3000, 3600);
    expect(basketball(strong, weak, 110).pHome).toBeGreaterThan(0.9);
    expect(basketball(weak, strong, 110).pAway).toBeGreaterThan(0.8);
  });
  it("Datenqualität nach Spielzahl, kleine Stichprobe wird zum Ligaschnitt gezogen", () => {
    expect(basketball(T(25, 2750, 2750), T(22, 2420, 2420), 110).quality).toBe("gut");
    expect(basketball(T(12, 1320, 1320), T(15, 1650, 1650), 110).quality).toBe("mittel");
    const early = basketball(T(3, 400, 300), T(3, 300, 400), 110), late = basketball(T(60, 8000, 6000), T(60, 6000, 8000), 110);
    expect(early.quality).toBe("niedrig"); expect(early.pHome).toBeLessThan(late.pHome);
  });
});
