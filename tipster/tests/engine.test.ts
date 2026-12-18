import { describe, it, expect } from "vitest";
import { fairOdds, ev, netProfit, payout, margin, removeMargin, kelly } from "../lib/engine/odds";
import { summarize } from "../lib/engine/bankroll";
import { scoreMatrix, markets, lambdas } from "../lib/engine/poisson";

describe("Verbindliche Testfälle", () => {
  it("50 % -> faire Quote 2,00", () => expect(fairOdds(0.5)).toBeCloseTo(2.0, 10));
  it("50 % bei Quote 2,10 -> EV 5 %", () => expect(ev(0.5, 2.1)).toBeCloseTo(0.05, 10));
  it("20 € @ 2,10 gewonnen -> 42 € Auszahlung, 22 € Netto", () => {
    expect(payout(20, 2.1)).toBeCloseTo(42, 10);
    expect(netProfit({ stake: 20, odds: 2.1, status: "won" })).toBeCloseTo(22, 10);
  });
  it("stornierter Einsatz erzeugt keinen Gewinn", () => expect(netProfit({ stake: 20, odds: 2.1, status: "void" })).toBe(0));
  it("Einzahlungen erscheinen nicht als Gewinn", () => {
    const s = summarize(100, [], [{ type: "deposit", amount: 500 }]);
    expect(s.profit).toBe(0); expect(s.balance).toBe(600); expect(s.roi).toBe(0);
  });
});
describe("Abrechnung", () => {
  it("halb gewonnen / halb verloren / Cashout", () => {
    expect(netProfit({ stake: 20, odds: 2, status: "half_won" })).toBeCloseTo(10);
    expect(netProfit({ stake: 20, odds: 2, status: "half_lost" })).toBeCloseTo(-10);
    expect(netProfit({ stake: 20, odds: 2, status: "cashout", cashout: 25 })).toBeCloseTo(5);
    expect(netProfit({ stake: 20, odds: 2, status: "open" })).toBe(0);
  });
  it("Bankroll-Kennzahlen", () => {
    const s = summarize(1000, [
      { stake: 10, odds: 2, status: "won" }, { stake: 10, odds: 2, status: "lost" }, { stake: 10, odds: 2, status: "lost" },
      { stake: 10, odds: 2, status: "open" }, { stake: 10, odds: 2, status: "void" }]);
    expect(s.profit).toBeCloseTo(-10); expect(s.turnover).toBe(30); expect(s.openStake).toBe(10);
    expect(s.maxLosingStreak).toBe(2); expect(s.maxDrawdown).toBeCloseTo(20); expect(s.hitRate).toBeCloseTo(1 / 3);
  });
});
describe("Marge und Kelly", () => {
  it("Marge 2,00/2,00 = 0 %, 1,90/1,90 ≈ 5,26 %", () => { expect(margin([2, 2])).toBeCloseTo(0); expect(margin([1.9, 1.9])).toBeCloseTo(0.05263, 4); });
  it("Margenbereinigung summiert zu 1", () => expect(removeMargin([2.1, 3.4, 3.6]).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10));
  it("Kelly 0 ohne Vorteil, 5 % Vorteil bei 2,10", () => { expect(kelly(0.4, 2)).toBe(0); expect(kelly(0.5, 2.1)).toBeCloseTo(0.05 / 1.1, 10); });
});
describe("Poisson", () => {
  const m = scoreMatrix(1.6, 1.2), mk = markets(m);
  it("Matrix und 1X2 summieren zu 1", () => {
    expect(m.flat().reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(mk["1X2"].home + mk["1X2"].draw + mk["1X2"].away).toBeCloseTo(1, 10);
  });
  it("Über + Unter = 1, Heimvorteil bei höherer Heim-Lambda", () => {
    expect(mk.overUnder[2.5].over + mk.overUnder[2.5].under).toBeCloseTo(1, 10);
    expect(mk["1X2"].home).toBeGreaterThan(mk["1X2"].away);
  });
  it("Dixon-Coles verändert Summe nicht", () => expect(scoreMatrix(1.4, 1.1, -0.1).flat().reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10));
  it("Bekannter Wert: P(0:0) bei lambda 1/1 = e^-2", () => expect(scoreMatrix(1, 1, 0, 14)[0][0]).toBeCloseTo(Math.exp(-2), 6));
  it("Lambdas: starker Angriff gegen schwache Abwehr", () => {
    const r = lambdas({ gp: 20, gf: 40, ga: 15 }, { gp: 20, gf: 18, ga: 36 }, 1.4);
    expect(r.lh).toBeGreaterThan(r.la); expect(r.quality).toBe("gut");
  });
});
