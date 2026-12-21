import { describe, it, expect } from "vitest";
import { buildStories, dayReview, goalsOf, MAX_PER_LEAGUE, notable, preview, report, type Story } from "../lib/redaktion";
import type { Match } from "../lib/data";
import type { MatchEvent } from "../lib/providers/espnParse";
const g = (side: "home" | "away", min: string, player: string, kind: MatchEvent["kind"] = "tor"): MatchEvent => ({ min, sec: null, side, kind, label: "Tor", player });
const M = (o: Partial<Match>): Match => ({ id: "ger.1:1", slug: "ger.1", home: "FC Nord", away: "SV Süd", kickoff: "2026-12-20T14:30:00Z", state: "post", league: "Bundesliga", country: "Deutschland", asOf: "2026-12-20T16:25:00Z", ...o } as Match);
// Jede Zahl in einem Satz muss in den Belegen desselben Satzes vorkommen (oder eine Zählung der Belege sein). So kann kein Satz eine Zahl behaupten, die nicht aus den Daten kommt.
function numbersBacked(s: Story) {
  for (const l of s.lines) {
    expect(l.facts.length, `${s.id}: Satz ohne Beleg: ${l.text}`).toBeGreaterThan(0);
    const facts = l.facts.map((f) => `${f.label} ${f.value}`).join(" | "), tokens = new Set(facts.match(/\d+(?:,\d+)?/g) ?? []);
    // Ganze Zahlen vergleichen, nicht Teilzeichenketten: „1“ ist nicht durch „12“ belegt.
    for (const n of l.text.match(/\d+(?:,\d+)?/g) ?? []) expect(tokens.has(n), `${s.id}: „${n}“ in „${l.text}“ ohne Beleg (${facts})`).toBe(true);
  }
}
describe("Eigene Sportredaktion: nur belegte Aussagen (V6.2)", () => {
  it("Spielbericht mit Torfolge, gedrehtem Spiel und Platzverweis", () => {
    const m = M({ homeScore: 2, awayScore: 1, events: [g("away", "10'", "Berg"), g("home", "55'", "Adler"), g("home", "88'", "Cem", "elfmeter"), { min: "70'", sec: null, side: "away", kind: "rot", label: "Rot", player: "Dorn" }] });
    const s = report(m)!;
    expect(s.headline).toBe("FC Nord gewinnt 2:1 gegen SV Süd");
    expect(s.lines.map((l) => l.text)).toEqual([
      "FC Nord gegen SV Süd endete 2:1.",
      "Tore: Berg 10. Minute, Adler 55. Minute, Cem (Elfmeter) 88. Minute.",
      "FC Nord lag zwischenzeitlich 0:1 zurück und drehte das Spiel.",
      "Platzverweis: Dorn (SV Süd, 70. Minute).",
    ]);
    numbersBacked(s);
    expect(s.source).toBe("ESPN (Spieldaten)");
    expect(s.href).toMatch(/^\/spiel\//);
  });
  it("passt der Spielverlauf nicht zum Endstand, entfallen Torfolge und Wende (nichts wird ergänzt)", () => {
    const m = M({ homeScore: 3, awayScore: 1, events: [g("home", "5'", "A"), g("away", "9'", "B")] });
    expect(goalsOf(m)).toBeNull();
    expect(report(m)!.lines.map((l) => l.text)).toEqual(["FC Nord gegen SV Süd endete 3:1."]);
  });
  it("Torschützen ohne Namen: keine Torfolge, aber das Ergebnis", () => {
    const m = M({ homeScore: 1, awayScore: 0, events: [{ min: "30'", sec: null, side: "home", kind: "tor", label: "Tor" }] });
    expect(report(m)!.lines).toHaveLength(1);
  });
  it("kein Bericht ohne Endstand oder vor Abpfiff", () => {
    expect(report(M({ state: "in", homeScore: 1, awayScore: 0 }))).toBeNull();
    expect(report(M({ homeScore: undefined, awayScore: undefined }))).toBeNull();
  });
  it("Auswärtssieg, Unentschieden und deutlicher Sieg", () => {
    expect(report(M({ homeScore: 0, awayScore: 2 }))!.headline).toBe("SV Süd gewinnt 2:0 bei FC Nord");
    expect(report(M({ homeScore: 1, awayScore: 1 }))!.headline).toBe("FC Nord und SV Süd trennen sich 1:1");
    const big = report(M({ homeScore: 5, awayScore: 0 }))!; expect(big.lines.at(-1)!.text).toBe("Mit 5 Toren Unterschied ist das ein deutlicher Sieg."); numbersBacked(big);
  });
  it("Vorschau nur mit Modellwerten, mit Tabellenplätzen und wahrscheinlichstem Ausgang", () => {
    const model = { quality: "mittel", sample: 15, lh: 1.72, la: 1.08, scorers: [], ranks: { home: 3, away: 12, teams: 18 }, picks: [{ id: "x", matchId: "m", market: "Ergebnis", pick: "Heimsieg", prob: 0.512, fair: 1.95 }, { id: "y", matchId: "m", market: "Ergebnis", pick: "Unentschieden", prob: 0.25, fair: 4 }] };
    const s = preview(M({ state: "pre", model } as Partial<Match>), "Europe/Berlin")!;
    expect(s.lines.map((l) => l.text)).toEqual([
      "Anstoß ist um 15:30 Uhr.",
      "FC Nord steht auf Platz 3, SV Süd auf Platz 12 von 18.",
      "Das Modell erwartet im Schnitt 1,7 zu 1,1 Tore, berechnet aus den Saisontoren beider Mannschaften.",
      "Am wahrscheinlichsten ist laut Modell ein Sieg von FC Nord (51 %). Das ist eine Einschätzung aus Tabellenwerten, keine Empfehlung.",
    ]);
    numbersBacked(s);
    expect(preview(M({ state: "pre" }), "Europe/Berlin")).toBeNull();
  });
  it("Tagesrückblick erst ab zwei beendeten Spielen, mit Bilanz und höchstem Sieg", () => {
    const ms = [M({ id: "a", homeScore: 3, awayScore: 0 }), M({ id: "b", home: "C", away: "D", homeScore: 1, awayScore: 1 }), M({ id: "c", home: "E", away: "F", homeScore: 0, awayScore: 2 }), M({ id: "d", state: "pre" })];
    const s = dayReview("ger.1", ms, "20261220")!;
    expect(s.lines.map((l) => l.text)).toEqual(["3 beendete Spiele (1 weiteres steht noch aus), 7 Tore, im Schnitt 2,3 pro Spiel.", "1 Heimsieg, 1 Unentschieden, 1 Auswärtssieg.", "Höchster Sieg: FC Nord 3:0 SV Süd."]);
    numbersBacked(s);
    expect(dayReview("ger.1", ms.slice(0, 1), "20261220")).toBeNull();
  });
  it("Auffällig: torreichstes Spiel erst ab sechs Toren", () => {
    expect(notable([M({ homeScore: 3, awayScore: 2 })], "d")).toEqual([]);
    const s = notable([M({ homeScore: 4, awayScore: 3 }), M({ id: "b", homeScore: 1, awayScore: 0 })], "d");
    expect(s[0].lines[0].text).toBe("FC Nord 4:3 SV Süd war mit 7 Toren das torreichste von 2 beendeten Fußballspielen in unseren Daten."); numbersBacked(s[0]);
  });
  it("nur gewählte Sportarten, höchstens zehn Meldungen pro Wettbewerb", () => {
    const many = Array.from({ length: 14 }, (_, i) => M({ id: `ger.1:${i}`, home: `H${i}`, away: `A${i}`, homeScore: i % 3, awayScore: 1 }));
    const nhl = M({ id: "nhl:1", slug: "nhl", league: "NHL", homeScore: 3, awayScore: 2 });
    const st = buildStories([...many, nhl], { tz: "Europe/Berlin", nowMs: Date.parse("2026-12-20T20:00:00Z"), sports: ["fussball"] });
    expect(st.filter((s) => s.slug === "ger.1").length).toBe(MAX_PER_LEAGUE);
    expect(st.some((s) => s.sport !== "fussball")).toBe(false);
    expect(buildStories([...many, nhl], { tz: "Europe/Berlin", nowMs: Date.parse("2026-12-20T20:00:00Z"), sports: ["eishockey"] }).every((s) => s.sport === "eishockey")).toBe(true);
  });
  it("Torfolge wird nach Spielzeit sortiert, auch wenn die Quelle sie anders liefert", () => {
    const m = M({ homeScore: 2, awayScore: 1, events: [g("home", "88'", "Cem"), g("away", "10'", "Berg"), g("home", "45+2'", "Adler")] });
    expect(goalsOf(m)!.map((x) => x.player)).toEqual(["Berg", "Adler", "Cem"]);
    const s = report(m)!; expect(s.lines[1].text).toBe("Tore: Berg 10. Minute, Adler 45+2. Minute, Cem 88. Minute."); expect(s.lines.some((l) => l.text.includes("drehte"))).toBe(true);
    expect(goalsOf(M({ homeScore: 1, awayScore: 0, events: [{ ...g("home", "", "Ohne"), min: "" }] }))).toBeNull();
  });
  it("mit Eigentor keine Aussage zur Wende (Zuordnung der Quelle nicht belegt)", () => {
    const s = report(M({ homeScore: 2, awayScore: 1, events: [g("away", "10'", "Berg"), g("home", "55'", "Adler", "eigentor"), g("home", "80'", "Cem")] }))!;
    expect(s.lines.some((l) => l.text.includes("drehte"))).toBe(false); numbersBacked(s);
  });
  it("Elfmeterschießen: kein „trennen sich“, im Tagesrückblick kein Unentschieden", () => {
    const pen = M({ id: "ger.dfb_pokal:1", slug: "ger.dfb_pokal", homeScore: 1, awayScore: 1, detail: "FT-Pens" });
    const s = report(pen)!; expect(s.headline).toBe("FC Nord gegen SV Süd: 1:1, Entscheidung im Elfmeterschießen"); expect(s.lines[0].text).toBe("FC Nord gegen SV Süd endete 1:1 (FT-Pens)."); numbersBacked(s);
    const so = M({ id: "ger.dfb_pokal:2", slug: "ger.dfb_pokal", homeScore: 0, awayScore: 0, events: [{ min: "120'", sec: null, side: "home", kind: "tor", label: "Tor", player: "X", shootout: true }] });
    const d = dayReview("ger.dfb_pokal", [pen, so, M({ id: "ger.dfb_pokal:3", slug: "ger.dfb_pokal", homeScore: 2, awayScore: 0 })], "20261220")!;
    expect(d.lines[1].text).toBe("1 Heimsieg, 0 Auswärtssiege, 2 im Elfmeterschießen entschieden."); numbersBacked(d);
    expect(report(M({ homeScore: 1, awayScore: 1, detail: "Also so" }))!.headline).toBe("FC Nord und SV Süd trennen sich 1:1");
  });
  it("unvollständiger Spieltag heißt Zwischenstand und nennt die offenen Spiele", () => {
    const d = dayReview("ger.1", [M({ id: "ger.1:1", homeScore: 1, awayScore: 0 }), M({ id: "ger.1:2", homeScore: 2, awayScore: 2 }), M({ id: "ger.1:3", state: "in", homeScore: 0, awayScore: 0 })], "20261220", "Sonntag")!;
    expect(d.headline).toBe("Bundesliga am Sonntag: Zwischenstand in Zahlen");
    expect(d.lines[0].text).toBe("2 beendete Spiele (1 weiteres steht noch aus), 5 Tore, im Schnitt 2,5 pro Spiel."); numbersBacked(d);
  });
  it("Eishockey: Spielbeginn statt Anstoß, kein Unentschieden im Rückblick", () => {
    const h = (id: string, a: number, b: number) => M({ id, slug: "nhl", league: "NHL", homeScore: a, awayScore: b });
    const d = dayReview("nhl", [h("nhl:1", 3, 2), h("nhl:2", 1, 4)], "20261220")!; expect(d.lines[1].text).toBe("1 Heimsieg, 1 Auswärtssieg."); expect(d.headline).toContain("der Spieltag in Zahlen");
    const p = preview(M({ id: "nhl:9", slug: "nhl", state: "pre", kickoff: "2026-12-21T00:00:00Z", model: { kind: "hockey", quality: "mittel", sample: 30, picks: [], scorers: [] } as any }), "Europe/Berlin")!;
    expect(p.lines[0].text).toBe("Spielbeginn ist um 01:00 Uhr.");
  });
  it("Eishockey-Gleichstand ohne Schießen gilt als unvollständig: kein „trennen sich“", () => {
    const h = (id: string, a: number, b: number, o: Partial<Match> = {}) => M({ id, slug: "nhl", league: "NHL", homeScore: a, awayScore: b, ...o });
    expect(report(h("nhl:1", 3, 3))).toBeNull();
    expect(report(h("nhl:2", 3, 3, { detail: "Final/SO" }))!.headline).toBe("FC Nord gegen SV Süd: 3:3, Entscheidung im Penaltyschießen");
    const d = dayReview("nhl", [h("nhl:1", 3, 3), h("nhl:3", 2, 1), h("nhl:4", 1, 4)], "20261220")!;
    expect(d.lines[0].text).toBe("2 beendete Spiele (1 ohne vollständiges Ergebnis), 8 Tore, im Schnitt 4,0 pro Spiel.");
  });
});
