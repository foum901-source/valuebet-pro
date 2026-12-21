import { describe, expect, it } from "vitest";
import { allOn, hiddenCount, inMine, inScope, mineLabel, normMine, parseMine, serializeMine, visibleSports } from "../lib/prefs";
import { LIVE_SPORTS, SPORTS, listInit, type SportKey } from "../lib/sport";

const ALL = SPORTS.map((s) => s.key);
describe("Persönliche Sportauswahl: Cookie lesen und schreiben", () => {
  it("ohne Cookie wurde noch nicht gewählt, es gelten alle Sportarten", () => {
    for (const v of [undefined, null, "", "   ", 7, {}, []]) expect(parseMine(v)).toEqual({ chosen: false, mine: null });
  });
  it("„alle“ heißt gewählt und alle Sportarten", () => {
    expect(parseMine("alle")).toEqual({ chosen: true, mine: null });
  });
  it("liest eine, mehrere oder alle Sportarten in fester Reihenfolge", () => {
    expect(parseMine("fussball").mine).toEqual(["fussball"]);
    expect(parseMine("eishockey.fussball").mine).toEqual(["fussball", "eishockey"]);
    expect(parseMine(ALL.join(".")).mine).toBeNull();
  });
  it("verwirft Unbekanntes, Dubletten und überlange Werte (Cookie ist nicht vertrauenswürdig)", () => {
    expect(parseMine("fussball.<script>.fussball.xyz").mine).toEqual(["fussball"]);
    expect(parseMine("nur.unbekannt")).toEqual({ chosen: true, mine: null });
    expect(parseMine("fussball,eishockey").mine).toBeNull(); // falsches Trennzeichen: nichts erkannt, also alle
    expect(parseMine(`${"x".repeat(200)}.tennis`).mine).toBeNull(); // nach 120 Zeichen abgeschnitten
    expect(parseMine("__proto__.constructor.tennis").mine).toEqual(["tennis"]);
  });
  it("schreibt dieselbe Form zurück, die gelesen wird", () => {
    for (const m of [null, ["fussball"], ["tennis", "fussball"], [...ALL]] as (SportKey[] | null)[]) expect(parseMine(serializeMine(m)).mine).toEqual(normMine(m));
    expect(serializeMine(["tennis", "fussball"])).toBe("fussball.tennis");
    expect(serializeMine([])).toBe("alle");
    expect(serializeMine([...ALL])).toBe("alle");
  });
});
describe("Persönliche Sportauswahl: was sichtbar ist", () => {
  const mine: SportKey[] = ["fussball", "eishockey"];
  it("ohne Auswahl ist alles sichtbar, mit Auswahl nur das Eigene", () => {
    expect(visibleSports(null)).toEqual(ALL);
    expect(visibleSports(mine)).toEqual(mine);
    expect(inMine("tennis", mine)).toBe(false);
    expect(inMine("tennis", null)).toBe(true);
    expect(hiddenCount(mine)).toBe(5);
    expect(hiddenCount(null)).toBe(0);
  });
  it("der Schalter zeigt alle Sportarten, ohne die Auswahl zu ändern", () => {
    expect(visibleSports(mine, true)).toEqual(ALL);
    expect(mine).toEqual(["fussball", "eishockey"]);
  });
  it("jede Sportart bleibt erreichbar: Ein Direktlink auf eine nicht gewählte Sportart schaltet auf alle", () => {
    expect(allOn(mine, false, "tennis")).toBe(true);
    expect(allOn(mine, false, "fussball")).toBe(false);
    expect(allOn(mine, false, "alle")).toBe(false);
    expect(allOn(mine, true, "alle")).toBe(true);
    expect(allOn(null, true, "tennis")).toBe(false); // ohne Auswahl gibt es keinen Schalter
  });
  it("filtert Events nach der Auswahl", () => {
    const evs = [{ id: "a", sport: "fussball" as SportKey }, { id: "b", sport: "tennis" as SportKey }, { id: "c", sport: "eishockey" as SportKey }];
    expect(inScope(evs, mine).map((e) => e.id)).toEqual(["a", "c"]);
    expect(inScope(evs, mine, true)).toHaveLength(3);
    expect(inScope(evs, null)).toHaveLength(3);
    expect(inScope(evs, ["mma"])).toEqual([]);
  });
  it("was die Person selbst gemerkt hat, bleibt sichtbar, auch aus einer nicht gewählten Sportart", () => {
    const evs = [{ id: "a", sport: "fussball" as SportKey }, { id: "b", sport: "tennis" as SportKey }, { id: "c", sport: "eishockey" as SportKey }, { id: "d", sport: "tennis" as SportKey }];
    const gemerkt = new Set(["b"]);
    expect(inScope(evs, ["fussball"], false, (e) => gemerkt.has(e.id)).map((e) => e.id)).toEqual(["a", "b"]);
    expect(inScope(evs, ["fussball"], false, () => false).map((e) => e.id)).toEqual(["a"]);
    expect(inScope(evs, null, false, () => false)).toHaveLength(4);
  });
  it("benennt die Auswahl kurz", () => {
    expect(mineLabel(null)).toBe("Alle Sportarten");
    expect(mineLabel(["fussball"])).toBe("Fußball");
    expect(mineLabel(["fussball", "eishockey"])).toBe("Fußball und Eishockey");
    expect(mineLabel(["fussball", "eishockey", "tennis"])).toBe("Fußball, Eishockey und Tennis");
    expect(mineLabel(["fussball", "eishockey", "tennis", "mma"])).toBe("Fußball, Eishockey und 2 weitere");
  });
  it("die Adresse trägt den Schalter (alle=1), damit Zurück und Neuladen ihn behalten", () => {
    const q = (s: string) => { const u = new URLSearchParams(s); return (k: string) => u.get(k); };
    expect(listInit(q("alle=1"), new Set()).all).toBe(true);
    expect(listInit(q("alle=ja"), new Set()).all).toBe(false);
    expect(listInit(q(""), new Set()).all).toBe(false);
  });
  it("Sportarten mit Datenquelle sind eine Teilmenge der Sportarten der App", () => {
    expect(LIVE_SPORTS.every((k) => ALL.includes(k))).toBe(true);
    expect(LIVE_SPORTS).toEqual(["fussball", "eishockey", "basketball", "mma", "boxen", "tennis"]);
  });
});
