import { describe, it, expect } from "vitest";
import { byLocalDay, inWindow } from "../lib/days";
import { ymdIn } from "../lib/tz";
import { dedupeNews, matchFor, pickLead, teamTokens, type TeamRef } from "../lib/news";
import { readWeb } from "../lib/ai";

describe("Spielplan: heute und die folgenden 29 Tage (V04)", () => {
  const m = (id: string, kickoff: string) => ({ id, kickoff });
  it("Tag 30 gehört dazu, Tag 31 nicht, gestern nicht", () => {
    const list = [m("gestern", "2026-12-19T22:30:00Z"), m("heute", "2026-12-20T14:30:00Z"), m("tag30", "2027-01-18T22:59:00Z"), m("tag31", "2027-01-18T23:00:00Z")];
    expect(inWindow(list, "Europe/Berlin", "20261220", 30, new Set(), ymdIn).map((x) => x.id)).toEqual(["heute", "tag30"]);
  });
  it("Zeitzonenwechsel: dieselben Zeitpunkte, anderes Fenster", () => {
    const list = [m("spaet", "2026-12-19T22:30:00Z"), m("nacht", "2026-12-21T02:00:00Z")];
    // New York: 19.12. 17:30 und 20.12. 21:00 Ortszeit
    expect(inWindow(list, "America/New_York", "20261219", 2, new Set(), ymdIn).map((x) => x.id)).toEqual(["spaet", "nacht"]);
    expect(inWindow(list, "Europe/Berlin", "20261220", 1, new Set(), ymdIn)).toEqual([]);
  });
  it("Doppelte fallen heraus, auch über die Grenze zweier Abschnitte", () => {
    const seen = new Set<string>(), a = inWindow([m("x", "2026-12-29T19:00:00Z"), m("x", "2026-12-29T19:00:00Z")], "Europe/Berlin", "20261220", 30, seen, ymdIn);
    const b = inWindow([m("x", "2026-12-29T19:00:00Z"), m("y", "2026-12-30T19:00:00Z")], "Europe/Berlin", "20261220", 30, seen, ymdIn);
    expect([a.length, b.map((x) => x.id)]).toEqual([1, ["y"]]);
  });
  it("gliedert nach dem Kalendertag der Person und schreibt das Datum aus", () => {
    const list = [{ kickoff: "2026-12-20T23:30:00Z" }, { kickoff: "2026-12-20T14:30:00Z" }, { kickoff: null }];
    const berlin = byLocalDay(list, "Europe/Berlin", "20261220", ymdIn);
    expect(berlin.map((b) => [b.label, b.items.length])).toEqual([["Heute · Sonntag, 20. Dezember", 1], ["Morgen · Montag, 21. Dezember", 1], ["Zeit offen", 1]]);
    expect(byLocalDay(list, "America/New_York", "20261220", ymdIn)[0].items.length).toBe(2);
    expect(byLocalDay([{ kickoff: "2026-12-24T17:00:00Z" }], "Europe/Berlin", "20261220", ymdIn)[0].label).toBe("Donnerstag, 24. Dezember");
  });
});

describe("Nachrichten (V06)", () => {
  const n = (headline: string, url: string, image?: string) => ({ headline, url, image });
  it("zeigt keine doppelten Artikel", () => {
    const out = dedupeNews([n("Bayern gewinnt in Mainz", "https://a.de/x?utm=1"), n("Bayern gewinnt in Mainz!", "https://b.de/y"), n("Anderes Thema", "https://a.de/x/"), n("Drittes Thema", "https://a.de/z"), n("  ", "https://a.de/leer")]);
    expect(out.map((x) => x.url)).toEqual(["https://a.de/x?utm=1", "https://a.de/z"]);
  });
  it("Aufmacher ist die erste Meldung mit Bild und steht nicht noch einmal in der Liste", () => {
    const a = n("Ohne Bild", "u1"), b = n("Mit Bild", "u2", "https://img/x.jpg"), c = n("Auch mit Bild", "u3", "https://img/y.jpg");
    const r = pickLead([a, b, c]);
    expect([r.lead, r.rest]).toEqual([b, [a, c]]);
    expect(pickLead([a]).lead).toBe(a);
    expect(pickLead([])).toEqual({ lead: null, rest: [] });
  });
  const ref = (id: string, home: string, away: string, kickoff: string, state: TeamRef["state"] = "pre"): TeamRef => ({ id, home, away, kickoff, state, href: `/spiel/${id}` });
  const games = [ref("1", "Bayern Munich", "Mainz", "2026-12-20T14:30:00Z", "post"), ref("2", "Borussia Dortmund", "Bayern Munich", "2026-12-23T19:30:00Z"), ref("3", "Borussia Monchengladbach", "TSV 1860 Munich", "2026-12-22T19:30:00Z"), ref("4", "Werder Bremen", "Mainz", "2026-12-27T14:30:00Z")];
  const tokens = teamTokens(games.flatMap((g) => [g.home, g.away]));
  it("nutzt nur eindeutige Namensteile", () => {
    expect([tokens.get("bayern"), tokens.get("dortmund"), tokens.get("munich"), tokens.get("borussia"), tokens.get("mainz"), tokens.get("1860")]).toEqual(["Bayern Munich", "Borussia Dortmund", undefined, undefined, "Mainz", undefined]);
  });
  it("führt von der Meldung zur betroffenen Partie", () => {
    expect(matchFor("Aufstellung: Bayern ohne Kane in Dortmund", "2026-12-23T18:30:00Z", games, tokens)?.id).toBe("2");
    expect(matchFor("Bayern schlägt Mainz deutlich", "2026-12-20T16:30:00Z", games, tokens)?.id).toBe("1");
    // ein Verein: die Partie, die am nächsten an der Veröffentlichung liegt
    expect(matchFor("Bayern: Trainer zufrieden", "2026-12-20T17:00:00Z", games, tokens)?.id).toBe("1");
    expect(matchFor("Bayern reist ohne Kapitän an", "2026-12-23T10:00:00Z", games, tokens)?.id).toBe("2");
  });
  it("ordnet im Zweifel nichts zu", () => {
    expect(matchFor("Dortmund und Bremen einigen sich auf Transfer", "2026-12-21T10:00:00Z", games, tokens)).toBeNull(); // zwei Vereine ohne gemeinsame Partie
    expect(matchFor("Bayern, Dortmund und Mainz im Fernduell", "2026-12-21T10:00:00Z", games, tokens)).toBeNull();
    expect(matchFor("Bayernliga startet in die Rückrunde", "2026-12-21T10:00:00Z", games, tokens)).toBeNull();
    expect(matchFor("München feiert den Nachwuchs", "2026-12-21T10:00:00Z", games, tokens)).toBeNull();
    expect(matchFor("DFB benennt Schiedsrichter", "2026-12-21T10:00:00Z", games, tokens)).toBeNull();
  });
  it("ein laufendes Spiel des Vereins geht vor, aber nur im Zeitfenster", () => {
    const live = [...games, ref("5", "Mainz", "Freiburg", "2026-12-21T09:00:00Z", "live")], tk = teamTokens(live.flatMap((g) => [g.home, g.away]));
    expect(matchFor("Mainz mit Blitzstart", "2026-12-21T09:20:00Z", live, tk)?.id).toBe("5");
    expect(matchFor("Mainz mit Blitzstart", "2026-12-20T15:00:00Z", live, tk)?.id).toBe("5"); // das Spiel vom Vortag (1) liegt näher, das laufende geht im Fenster trotzdem vor
    expect(matchFor("Mainz plant den Sommer", "2026-12-27T14:00:00Z", live, tk)?.id).toBe("4"); // sechs Tage später: das laufende Spiel ist zu weit weg
  });
  it("verknüpft nichts außerhalb von 36 Stunden oder ohne gültige Zeit", () => {
    expect(matchFor("Bayern holt neuen Stürmer", "2026-12-25T12:00:00Z", games, tokens)).toBeNull(); // nächste Partie liegt mehr als 36 Stunden zurück
    expect(matchFor("Bayern holt neuen Stürmer", "2026-12-18T12:00:00Z", games, tokens)).toBeNull();
    expect(matchFor("Bayern schlägt Mainz deutlich", "kein Datum", games, tokens)).toBeNull();
    expect(matchFor("Bayern vor dem Topspiel", "2026-12-22T09:00:00Z", games, tokens)?.id).toBe("2"); // 34,5 Stunden vor dem Anstoß
  });
});

describe("Assistent: gemessener Quellenmodus", () => {
  const msg = (annotations: unknown[]) => ({ type: "message", content: [{ type: "output_text", text: "Antwort\nSICHERHEIT: 70 | QUELLE: Internet", annotations }] });
  it("erkennt einen ausgeführten Suchaufruf und übernimmt nur sichere Fundstellen", () => {
    const r = readWeb({ output: [{ type: "web_search_call", status: "completed" }, msg([{ type: "url_citation", url: "https://www.sportschau.de/a?utm_source=x", title: "Bericht\u202e" }, { type: "url_citation", url: "http://unsicher.example/a", title: "http" }, { type: "url_citation", url: "javascript:alert(1)", title: "js" }, { type: "url_citation", url: "https://user:pw@boese.example/", title: "mit Zugang" }, { type: "url_citation", url: "https://www.sportschau.de/a?utm_source=x", title: "doppelt" }, { type: "file_citation", url: "https://x.example" }])] });
    expect(r.searched).toBe(true);
    expect(r.belege).toEqual([{ url: "https://www.sportschau.de/a", title: "Bericht" }]);
    expect(r.raw.startsWith("Antwort")).toBe(true);
  });
  it("meldet keine Suche, wenn keine gemeldet wurde, und übersteht unbekannte Formen", () => {
    expect(readWeb({ output: [msg([])] }).searched).toBe(false);
    for (const bad of [null, undefined, 7, "x", {}, { output: "x" }, { output: [null, 3, { content: "x" }] }]) expect(readWeb(bad)).toEqual({ raw: "", searched: false, belege: [] });
  });
  it("begrenzt die Fundstellen auf fünf", () => {
    expect(readWeb({ output: [{ type: "web_search_call" }, msg(Array.from({ length: 9 }, (_, i) => ({ type: "url_citation", url: `https://q${i}.example/`, title: `T${i}` })))] }).belege.length).toBe(5);
  });
});

import { canTip, toEv } from "../lib/ev";
describe("Tippspiel-Regel an einer Stelle", () => {
  const base = { id: "ger.1:1", slug: "ger.1", home: "A", away: "B", kickoff: "2026-12-21T19:30:00Z", league: "Bundesliga", state: "pre" as const };
  it("bietet den Tipp nur an, wo die Schnittstelle ihn annimmt", () => {
    expect(canTip({ slug: "ger.1", model: { kind: "soccer", quality: "hoch" } })).toBe(true);
    expect(canTip({ slug: "ger.1", model: { kind: "soccer", quality: "niedrig" } })).toBe(false);
    expect(canTip({ slug: "nba", model: { kind: "basketball", quality: "hoch" } })).toBe(false);
    expect(canTip({ slug: "nhl", model: { kind: "soccer", quality: "hoch" } })).toBe(false);
    expect(canTip({ slug: "ger.1", model: null })).toBe(false);
    expect(canTip({ slug: "ger.1" })).toBe(false);
  });
  it("gibt die Regel an die Ereigniszeile weiter", () => {
    expect(toEv({ ...base, model: { kind: "soccer", quality: "mittel" } }, "2026-12-20T10:00:00Z").tipp).toBe(true);
    expect(toEv(base, "2026-12-20T10:00:00Z").tipp).toBe(false);
  });
});


import { MODELL_HINWEIS, analyse, changedSince, readSnap, type AModel } from "../lib/analyse";
describe("Analyse in Worten (V08, F12, F14)", () => {
  const md = (h: number, d: number | null, a: number, extra: Partial<AModel> = {}): AModel => ({ quality: "mittel", sample: 15, lh: 1.6, la: 1.1, scorers: [], picks: [{ pick: "Heimsieg", prob: h, market: "Ergebnis" }, ...(d === null ? [] : [{ pick: "Unentschieden", prob: d, market: "Ergebnis" }]), { pick: "Auswärtssieg", prob: a, market: "Ergebnis" }], ...extra });
  const A = (m?: AModel) => analyse({ home: "Nordstadt", away: "Hafenstadt", model: m }, "ESPN");
  it("nennt ein offenes Spiel offen und behauptet keinen Vorteil bei 50 zu 50", () => {
    const bb = A(md(0.5, null, 0.5, { kind: "basketball" }));
    expect(bb.offen).toBe(true); expect(bb.kern).toBe("Offenes Spiel: Das Modell sieht keinen klaren Favoriten (höchster Wert 50 %)."); expect(bb.kern).not.toContain("Vorteil");
    expect(A(md(0.36, 0.3, 0.34)).offen).toBe(true);
    expect(A(md(0.52, null, 0.48, { kind: "basketball" })).offen).toBe(true); // 4 Punkte Abstand und unter 55 %
  });
  it("Vorteil erst mit Abstand, klar favorisiert ab 60 %", () => {
    expect(A(md(0.45, 0.28, 0.27)).kern).toBe("Nordstadt hat laut Modell einen Vorteil (45 %), entschieden ist nichts.");
    expect(A(md(0.2, 0.18, 0.62)).kern).toBe("Hafenstadt geht laut Modell klar favorisiert ins Spiel (62 %).");
    expect(A(md(0.3, 0.42, 0.28)).kern).toContain("Unentschieden für den wahrscheinlichsten Ausgang (42 %)");
  });
  it("macht keine Häufigkeitsaussagen und verspricht nichts", () => {
    for (const m of [md(0.45, 0.28, 0.27), md(0.5, null, 0.5, { kind: "basketball" }), md(0.2, 0.18, 0.62), md(0.3, 0.42, 0.28)]) {
      const a = A(m), all = [a.kern, a.einfach, a.gegen, a.unsicher, ...a.faktoren.map((f) => f.text)].join(" ");
      expect(all).not.toMatch(/von 10 |von 100 |solchen Spielen|sicher(?!heit)|garantiert|Gewinn|Wette|Quote/i);
      expect(a.unsicher).toContain("nicht validiert");
      expect(a.faktoren.length).toBeLessThanOrEqual(3); for (const f of a.faktoren) expect(f.beleg.length).toBeGreaterThan(3);
    }
    expect(A(md(0.45, 0.28, 0.27)).gegen).toContain("rechnet mit 55 % für einen anderen Ausgang");
    expect(MODELL_HINWEIS).toContain("nicht validiert");
  });
  it("ohne Modellwerte: keine Zahl, sondern was fehlt", () => {
    const a = A(undefined);
    expect([a.kind, a.probs.length, a.faktoren.length]).toEqual(["keine", 0, 0]); expect(a.fehlt[0]).toContain("Tabellenwerte");
  });
  it("meldet Änderungen erst ab drei Prozentpunkten", () => {
    const alt = readSnap(A(md(0.45, 0.28, 0.27)), "2026-12-19T10:00:00Z");
    expect(changedSince(alt, A(md(0.47, 0.27, 0.26)))).toEqual([]);
    expect(changedSince(alt, A(md(0.5, 0.26, 0.24))).map((c) => c.label)).toEqual(["Sieg Nordstadt", "Sieg Hafenstadt"]);
    expect(changedSince(null, A(md(0.5, 0.26, 0.24)))).toEqual([]);
  });
});

import { isStale } from "../lib/sport";
import { loadErrors } from "../lib/ev";
describe("Datenstand und Ladefehler", () => {
  it("unbekannte Abrufzeit gilt im laufenden Spiel als verzögert, nie als frisch", () => {
    const now = Date.parse("2026-12-20T16:00:00Z");
    expect(isStale({ state: "live", asOf: "" }, now)).toBe(true);
    expect(isStale({ state: "pause", asOf: "kein Datum" }, now)).toBe(true);
    expect(isStale({ state: "live", asOf: "2026-12-20T15:59:00Z" }, now)).toBe(false);
    expect(isStale({ state: "pre", asOf: "" }, now)).toBe(false);
    expect(isStale({ state: "post", asOf: "" }, now)).toBe(false);
  });
  it("ordnet Ladefehler der Sportart zu, unbekannte gelten für alle", () => {
    expect(loadErrors(["NBA: Quelle nicht erreichbar", "Bundesliga: HTTP 503", "Etwas anderes ist kaputt"])).toEqual([{ text: "NBA: Quelle nicht erreichbar", sport: "basketball" }, { text: "Bundesliga: HTTP 503", sport: "fussball" }, { text: "Etwas anderes ist kaputt" }]);
  });
});

import { listInit } from "../lib/sport";
describe("Listenzustand aus der Adresse (Zurück ergibt dasselbe wie ein Direktaufruf)", () => {
  const q = (s: string) => { const u = new URLSearchParams(s); return (k: string) => u.get(k); };
  const ids = new Set(["a", "b", "c", "d", "e"]);
  it("liest Sportart, Ansicht, Sortierung, Suche und Parallelansicht", () => {
    expect(listInit(q("s=fussball&g=liga&v=fav&q=Bayern&mv=a,x,b"), ids)).toEqual({ sport: "fussball", view: "fav", sort: "liga", q: "Bayern", multi: ["a", "b"], all: false });
    expect(listInit(q(""), ids)).toEqual({ sport: "alle", view: "alle", sort: "zeit", q: "", multi: [], all: false });
    expect(listInit(q("live=1"), ids).view).toBe("live");
  });
  it("nimmt nichts Ungültiges an und begrenzt die Parallelansicht auf vier", () => {
    const i = listInit(q(`s=<script>&g=kaputt&v=???&q=${"x".repeat(200)}&mv=a,b,c,d,e`), ids);
    expect([i.sport, i.sort, i.view, i.q.length, i.multi]).toEqual(["alle", "zeit", "alle", 60, ["a", "b", "c", "d"]]);
  });
  it("Live-Zentrale: immer Live-Filter, ohne Suche", () => {
    expect(listInit(q("v=fav&q=abc&s=eishockey"), ids, true)).toEqual({ sport: "eishockey", view: "live", sort: "zeit", q: "", multi: [], all: false });
  });
});

import { evStatus, hadShootout, stateOf } from "../lib/ev";
import { isPublicPath } from "../lib/publicPreview";
import { nextBatch } from "../lib/live";
import { safeImage } from "../lib/providers/espn";
describe("Zustand eines Spiels: nie roh von der Quelle", () => {
  it("unterbrochen, nicht abgeschlossen, verlegt und abgesagt sind nie beendet", () => {
    expect(evStatus("fussball", { state: "post", sname: "STATUS_SUSPENDED" })).toEqual({ state: "verlegt", end: "unterbrochen" }); // enthält die Buchstaben PEN und war früher "n. E."
    expect(evStatus("fussball", { state: "post", sname: "STATUS_UNBEKANNT", done: false })).toEqual({ state: "verlegt", end: "ohne Endstand" });
    expect(evStatus("fussball", { state: "post", sname: "STATUS_POSTPONED", done: false }).state).toBe("verlegt");
    expect(evStatus("fussball", { state: "post", sname: "STATUS_ABANDONED" })).toEqual({ state: "abgesagt", end: "abgebrochen" });
    expect(evStatus("fussball", { state: "post", sname: "STATUS_FORFEIT", done: true })).toEqual({ state: "post", end: "Wertung" });
    expect(evStatus("fussball", { state: "post", sname: "STATUS_FULL_TIME", done: true })).toEqual({ state: "post", end: undefined });
    expect(stateOf({ slug: "ger.1", state: "post", sname: "STATUS_POSTPONED" })).toBe("verlegt");
    expect(stateOf({ slug: "ger.1", state: "in", sname: "STATUS_HALFTIME" })).toBe("pause");
  });
  it("Elfmeter- und Penaltyschießen nur bei den festen Meldungen der Quelle", () => {
    expect(evStatus("fussball", { state: "post", sname: "STATUS_FINAL_PEN" }).end).toBe("n. E.");
    expect(evStatus("eishockey", { state: "post", sname: "STATUS_FINAL", detail: "Final/SO" }).end).toBe("n. P.");
    expect(evStatus("eishockey", { state: "post", sname: "STATUS_FINAL", detail: "Final/2OT" }).end).toBe("n. V.");
    expect(evStatus("eishockey", { state: "in", period: 5, sname: "STATUS_IN_PROGRESS", clock: "12:00" }).seg).toBe("2. Verlängerung");
    expect(evStatus("eishockey", { state: "in", period: 5, sname: "STATUS_SHOOTOUT" }).seg).toBe("Penaltyschießen");
    expect(hadShootout({ slug: "nhl", state: "post", sname: "STATUS_FINAL", detail: "Final/SO" })).toBe(true);
    expect(hadShootout({ slug: "nhl", state: "post", sname: "STATUS_FINAL", detail: "Final/OT" })).toBe(false);
  });
});
describe("Öffentliche Vorschau: Pfadregel", () => {
  it("Werkzeuge mit Quoten bleiben in jeder Schreibweise gesperrt", () => {
    for (const p of ["/analysen/werkzeuge", "/analysen/werkzeuge/x", "/analysen/%77erkzeuge", "/analysen/Werkzeuge", "/analysen/WERKZEUGE/x", "/analysen//werkzeuge", "/analysen/./werkzeuge", "/analysen/x/../werkzeuge", "/analysen/werkzeuge%2Fx", "/analysen/%2577erkzeuge", "/analysen\\werkzeuge", "/%E0%A4%A"]) expect(isPublicPath(p, "GET"), p).toBe(false);
  });
  it("lesende Seiten bleiben erreichbar, schreibende Aufrufe nie", () => {
    for (const p of ["/", "/analysen", "/analysen/creator", "/demo/kampfabend", "/team/ger.1/108", "/spiel/ger.1%3A123", "/api/live"]) expect(isPublicPath(p, "GET"), p).toBe(true);
    for (const p of ["/", "/analysen", "/api/live"]) expect(isPublicPath(p, "POST"), p).toBe(false);
    for (const p of ["/api/tipp", "/api/glocke", "/api/chat", "/chat", "/value", "/scheine", "/tippspiel", "/einstellungen", "/host", "/admin"]) expect(isPublicPath(p, "GET"), p).toBe(false);
  });
});
describe("Live-Abfrage reihum und geprüfte Bildadressen", () => {
  it("bis 30 Spiele alle auf einmal, darüber reihum ohne Lücke", () => {
    const few = Array.from({ length: 12 }, (_, i) => i); expect(nextBatch(few, 7)).toEqual({ batch: few, next: 0 });
    const many = Array.from({ length: 70 }, (_, i) => i), seen = new Set<number>(); let from = 0;
    for (let r = 0; r < 3; r++) { const b = nextBatch(many, from); expect(b.batch).toHaveLength(30); b.batch.forEach((x) => seen.add(x)); from = b.next; }
    expect(seen.size).toBe(70); expect(nextBatch(many, 60).batch.slice(0, 12)).toEqual([60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 0, 1]);
  });
  it("Wappen nur von den Bildservern der Quelle und nur über https", () => {
    expect(safeImage("https://a.espncdn.com/i/teamlogos/soccer/500/132.png")).toBe("https://a.espncdn.com/i/teamlogos/soccer/500/132.png");
    for (const u of ["http://a.espncdn.com/x.png", "https://boese.example/x.png", "https://espncdn.com.boese.example/x.png", "javascript:alert(1)", "", undefined, 7]) expect(safeImage(u)).toBe("");
  });
});
describe("Nachrichten: andere Mannschaft des Vereins", () => {
  const r = (id: string, home: string, away: string, kickoff: string): TeamRef => ({ id, home, away, kickoff, state: "pre", href: `/spiel/${id}` }), g = [r("1", "Bayern Munich", "Mainz", "2026-12-20T14:30:00Z")], tk = teamTokens(["Bayern Munich", "Mainz"]);
  it("verknüpft Meldungen zu Frauen-, Nachwuchs- und zweiten Mannschaften nicht mit dem Spiel der Männer", () => {
    for (const h of ["Bayern-Frauen gewinnen das Topspiel", "Bayern II verliert in Mainz", "Mainz U19 holt den Titel", "Bayern Amateure mit neuem Trainer", "Bayern Women sign striker"]) expect(matchFor(h, "2026-12-20T10:00:00Z", g, tk), h).toBeNull();
    expect(matchFor("Bayern gewinnt das Topspiel", "2026-12-20T17:00:00Z", g, tk)?.id).toBe("1");
  });
});
describe("Analyse: Eishockey ist reguläre Spielzeit", () => {
  it("nennt 60 Minuten in Aussage und Beschriftung und kein Fußball-Modell", () => {
    const md: AModel = { quality: "mittel", sample: 30, lh: 3.1, la: 2.6, scorers: [], picks: [{ pick: "Heimsieg", prob: 0.47, market: "Ergebnis" }, { pick: "Unentschieden", prob: 0.2, market: "Ergebnis" }, { pick: "Auswärtssieg", prob: 0.33, market: "Ergebnis" }] };
    const a = analyse({ home: "Eisbären", away: "Haie", slug: "nhl", model: md }, "ESPN");
    expect(a.kind).toBe("eishockey"); expect(a.kern).toBe("Eisbären hat laut Modell einen Vorteil (47 % für einen Sieg nach 60 Minuten), entschieden ist nichts.");
    expect(a.probs.map((p) => p.label)).toEqual(["Sieg Eisbären nach 60 Minuten", "Unentschieden nach 60 Minuten", "Sieg Haie nach 60 Minuten"]);
    expect(a.einfach).toContain("Verlängerung oder Penaltyschießen"); expect(a.unsicher).toContain("Eishockey-Modell"); expect(a.unsicher).not.toContain("Fußball");
    expect(analyse({ home: "A", away: "B", slug: "ger.1", model: md }, "ESPN").kind).toBe("fussball");
  });
});
