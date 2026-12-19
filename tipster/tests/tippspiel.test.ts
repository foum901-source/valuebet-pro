import { describe, it, expect } from "vitest";
import { pointsFor, outcomeOf, scoreTips, board, levelOf, dayStreak, weekKey, streakBoost, type Tip, type TipPick } from "../lib/tippspiel";
import { hasInsult, hasLink, validNick, penaltyHours, isMuted } from "../lib/moderation";
const tip = (d: string, f: string, pick: TipPick, prob: number, day: number): Tip => ({ device_id: d, fixture_id: f, pick, prob, kickoff: `2026-12-${String(day).padStart(2, "0")}T15:00:00Z` });
describe("Punkte", () => {
  it("schwerer Tipp gibt mehr, begrenzt auf 10 bis 60", () => { expect(pointsFor(0.5)).toBe(20); expect(pointsFor(0.2)).toBe(50); expect(pointsFor(0.05)).toBe(60); expect(pointsFor(0.99)).toBe(10); expect(pointsFor(0)).toBe(10); expect(pointsFor(NaN)).toBe(10); });
  it("Ausgang nur bei genau einer gewonnenen Auswahl", () => { expect(outcomeOf([{ selection: "Heimsieg", status: "verloren" }, { selection: "Unentschieden", status: "gewonnen" }])).toBe("D"); expect(outcomeOf([{ selection: "Heimsieg", status: "offen" }])).toBeNull(); expect(outcomeOf([{ selection: "Heimsieg", status: "gewonnen" }, { selection: "Unentschieden", status: "gewonnen" }])).toBeNull(); });
});
describe("Serien-Boost und Rangliste", () => {
  const out = new Map<string, TipPick>([["a", "H"], ["b", "H"], ["c", "H"], ["d", "A"], ["e", "H"]]);
  it("Boost ab 3 richtigen in Folge, Reset nach Fehlern, offene Spiele zählen nicht", () => {
    const tips = [tip("x", "a", "H", .5, 1), tip("x", "b", "H", .5, 2), tip("x", "c", "H", .5, 3), tip("x", "d", "H", .5, 4), tip("x", "e", "H", .5, 5), tip("x", "z", "H", .5, 6)];
    const s = scoreTips(tips, out);
    expect(s.map((x) => x.points)).toEqual([20, 20, 24, 0, 20]); expect(streakBoost(5)).toBe(1.5);
  });
  it("Rangliste sortiert und filtert nach Zeitraum", () => {
    const s = scoreTips([tip("x", "a", "H", .5, 1), tip("y", "a", "A", .5, 1), tip("y", "b", "H", .25, 19)], new Map<string, TipPick>([["a", "H"], ["b", "H"]]));
    expect(board(s, "gesamt").map((r) => [r.device_id, r.points])).toEqual([["y", 40], ["x", 20]]);
    expect(board(s, "heute", new Date("2026-12-19T12:00:00Z")).map((r) => r.device_id)).toEqual(["y"]);
    expect(weekKey("2026-12-19T12:00:00Z")).toBe("2026-12-14");
  });
});
describe("Level und Tage", () => {
  it("Level steigt mit Punkten", () => { expect(levelOf(0).level).toBe(1); expect(levelOf(100).level).toBe(2); expect(levelOf(299).level).toBe(2); expect(levelOf(300).level).toBe(3); expect(levelOf(-5).xp).toBe(0); });
  it("Tagesserie endet heute oder gestern", () => { const now = new Date("2026-12-19T12:00:00Z"); expect(dayStreak(["2026-12-19T08:00:00Z", "2026-12-18T20:00:00Z", "2026-12-17T10:00:00Z", "2026-12-15T10:00:00Z"], now)).toBe(3); expect(dayStreak(["2026-12-18T10:00:00Z"], now)).toBe(1); expect(dayStreak(["2026-12-10T10:00:00Z"], now)).toBe(0); expect(dayStreak([], now)).toBe(0); });
});
describe("Moderation", () => {
  it("erkennt starke Beleidigungen auch mit Zahlen, nicht harmlose Wörter", () => { expect(hasInsult("du Arschloch")).toBe(true); expect(hasInsult("Du b1st ein Idiot")).toBe(true); expect(hasInsult("Tolle Analyse, aber die Quote passt nicht")).toBe(false); expect(hasInsult("Hurensohn")).toBe(true); expect(hasInsult("Depperl Kassel")).toBe(false); });
  it("erkennt Links", () => { expect(hasLink("schau https://x.de")).toBe(true); expect(hasLink("auf bet365.com")).toBe(true); expect(hasLink("1:0 für Bayern")).toBe(false); });
  it("Strafstufen und Stummschaltung", () => { expect([1, 2, 3, 9].map(penaltyHours)).toEqual([1, 3, 6, 6]); expect(isMuted(new Date(Date.now() + 5000).toISOString())).toBe(true); expect(isMuted(null)).toBe(false); expect(isMuted("2020-01-01T00:00:00Z")).toBe(false); });
  it("Spitznamen", () => { expect(validNick("Noah_10")).toBe(true); expect(validNick("A")).toBe(false); expect(validNick("Admin")).toBe(false); expect(validNick("Host Max")).toBe(false); expect(validNick(" x ")).toBe(false); expect(validNick("<b>")).toBe(false); expect(validNick("Arschloch")).toBe(false); });
});

import { dayStreak as ds, scoreTips as st } from "../lib/tippspiel";
import { validNick as vn } from "../lib/moderation";
describe("Review-Fixes", () => {
  it("Serie über Zeitumstellung (Herbst und Frühjahr)", () => {
    expect(ds(["2027-10-30T10:00:00Z", "2027-10-31T10:00:00Z"], new Date("2027-10-31T22:30:00Z"))).toBe(2);
    expect(ds(["2027-03-27T10:00:00Z", "2027-03-28T10:00:00Z", "2027-03-29T10:00:00Z"], new Date("2027-03-28T22:30:00Z"))).toBe(3);
  });
  it("gleicher Anstoß: Ergebnis hängt nicht von der Eingabereihenfolge ab", () => {
    const t = (f: string, pick: "H" | "A") => ({ device_id: "d", fixture_id: f, pick, prob: 0.5, kickoff: "2026-12-19T15:00:00Z" });
    const out = new Map<string, "H" | "A">([["a", "H"], ["b", "H"]]);
    const x = st([t("a", "H"), t("b", "A")], out).map((s) => s.points), y = st([t("b", "A"), t("a", "H")], out).map((s) => s.points);
    expect(x).toEqual(y);
  });
  it("reservierte Namen nur am Wortanfang", () => {
    expect(vn("Ghost")).toBe(true); expect(vn("Badminton")).toBe(true);
    expect(vn("Admin")).toBe(false); expect(vn("Der Admin")).toBe(false); expect(vn("Host_1")).toBe(false);
  });
});
