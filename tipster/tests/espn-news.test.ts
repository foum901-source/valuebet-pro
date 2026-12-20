import { describe, it, expect } from "vitest";
import { parseNews, parseLineups } from "../lib/providers/espn";
const art = (o: object) => ({ id: 1, headline: "Titel", published: "2026-12-18T23:03:32Z", links: { web: { href: "https://www.espn.com/a" } }, premium: false, ...o });
import { safeUrl } from "../lib/providers/espn";
describe("safeUrl und Duplikate", () => {
  it("nur https auf espn.com", () => {
    expect(safeUrl("https://www.espn.com/x")).toContain("espn.com"); expect(safeUrl("https://espn.com/x")).toBeTruthy();
    for (const u of ["http://www.espn.com/x", "data:text/html,x", "//espn.com/x", "https://evil.com/espn.com", "https://espn.com.evil.com/x", "https://wettanbieter.de/bonus"]) expect(safeUrl(u)).toBe("");
  });
  it("doppelte IDs entfallen", () => { expect(parseNews({ articles: [art({ id: 5 }), art({ id: 5 })] })).toHaveLength(1); });
});
describe("parseNews (Struktur wie von ESPN am 19.12.2026 geliefert)", () => {
  it("übernimmt Überschrift, Zeit, Link, Byline und sortiert neu zuerst", () => {
    const r = parseNews({ articles: [art({ id: 1, published: "2026-12-18T10:00:00Z", byline: "PA" }), art({ id: 2, published: "2026-12-18T20:00:00Z" })] });
    expect(r.map((x) => x.id)).toEqual(["2", "1"]); expect(r[1].byline).toBe("PA"); expect(r[0].byline).toBeUndefined();
  });
  it("verwirft unsichere/kaputte/Premium-Einträge und entfernt spitze Klammern", () => {
    const r = parseNews({ articles: [art({ links: { web: { href: "javascript:alert(1)" } } }), art({ headline: "" }), art({ published: "kaputt" }), art({ premium: true }), art({ id: 9, headline: "<b>Hi</b>" })] });
    expect(r).toHaveLength(1); expect(r[0].headline).toBe("Hi"); // seit V6.1 wie bei den deutschen Feeds: Auszeichnung wird entfernt, nicht als Text gezeigt
  });
  it("leer, null und limit", () => {
    expect(parseNews(null)).toEqual([]); expect(parseNews({ articles: "x" })).toEqual([]);
    expect(parseNews({ articles: [art({ id: 1 }), art({ id: 2 })] }, 1)).toHaveLength(1);
  });
});
const side = (n: number, home: boolean) => ({ homeAway: home ? "home" : "away", formation: "4-3-3", roster: Array.from({ length: 14 }, (_, i) => ({ starter: i < n, jersey: String(i + 1), athlete: { displayName: `Spieler ${i + 1}` }, position: { abbreviation: "M" } })) });
describe("parseLineups (ANNAHME der ESPN-Struktur, live nicht geprüft)", () => {
  it("Startelf ab 9 Spielern, sonst null", () => {
    const r = parseLineups({ rosters: [side(11, true), side(11, false)] });
    expect(r?.home?.starters).toHaveLength(11); expect(r?.home?.bench).toHaveLength(3); expect(r?.home?.formation).toBe("4-3-3");
    expect(parseLineups({ rosters: [side(5, true)] })).toBeNull();
  });
  it("fehlende Felder", () => { expect(parseLineups({})).toBeNull(); expect(parseLineups(null)).toBeNull(); });
});
