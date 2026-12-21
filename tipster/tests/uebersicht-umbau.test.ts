import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { tableRows, tableColumns } from "../lib/table";
import { liveCandidates, applyFresh } from "../lib/liveList";
import { AREAS, MORE, SUB, TABS, activeArea, activeSub, leagueGroups } from "../lib/navtree";
import { effectiveView, parseView } from "../lib/viewplan";
import { parseNews, safeImage } from "../lib/providers/espn";
import { flagOf } from "../lib/flags";
const NOW = Date.parse("2026-12-20T20:00:00Z");
const M = (id: string, state: "pre" | "in" | "post", kickoff: string) => ({ id, kickoff, state } as { id: string; kickoff: string; state: "pre" | "in" | "post"; clock?: string; homeScore?: number; awayScore?: number });
describe("tableRows", () => {
  const s = (team: string, o: object = {}) => ({ team, gp: 10, gf: 10, ga: 5, ...o });
  it("nimmt eindeutige Platzierungen der Quelle", () => { const r = tableRows([s("B", { rank: 2, pts: 20 }), s("A", { rank: 1, pts: 25 })]); expect(r.map((x) => x.team)).toEqual(["A", "B"]); expect(r[0].diff).toBe(5); });
  it("sortiert nach Punkten und Toren bei doppelten Platzierungen (zwei Staffeln)", () => { const r = tableRows([s("A", { rank: 1, pts: 10 }), s("B", { rank: 1, pts: 30 })]); expect(r.map((x) => [x.team, x.rank])).toEqual([["B", 1], ["A", 2]]); });
  it("ohne Punkte (Basketball) zählt Siege, Spalten fehlen ehrlich", () => { const r = tableRows([s("A", { w: 5, l: 5 }), s("B", { w: 8, l: 2 })]); expect(r[0].team).toBe("B"); expect(tableColumns(r)).toEqual({ w: true, d: false, l: true, pts: false }); });
  it("verwirft Zeilen mit fehlenden Zahlen und kann leer sein", () => { expect(tableRows([{ team: "X", gp: NaN, gf: 1, ga: 1 }])).toEqual([]); expect(tableRows([])).toEqual([]); });
});
describe("Live-Liste", () => {
  it("nimmt laufende und überfällige Spiele, nicht beendete oder zukünftige", () => {
    const ms = [M("a", "in", "2026-12-20T19:00:00Z"), M("b", "pre", "2026-12-20T19:30:00Z"), M("c", "pre", "2026-12-20T21:00:00Z"), M("d", "post", "2026-12-20T17:00:00Z"), M("e", "pre", "2026-12-20T14:00:00Z")];
    expect(liveCandidates(ms, NOW).map((m) => m.id)).toEqual(["a", "b"]);
  });
  it("begrenzt auf 30", () => { const ms = Array.from({ length: 40 }, (_, i) => M(`x${i}`, "in", `2026-12-20T19:${String(i % 60).padStart(2, "0")}:00Z`)); expect(liveCandidates(ms, NOW)).toHaveLength(30); });
  it("legt frische Stände auf, lässt den Rest unverändert", () => {
    const r = applyFresh([M("a", "pre", "2026-12-20T19:30:00Z"), M("z", "pre", "2026-12-20T23:00:00Z")], [{ id: "a", state: "in", clock: "12'", homeScore: 1, awayScore: 0 }]);
    expect(r[0]).toMatchObject({ state: "in", clock: "12'", homeScore: 1, awayScore: 0 }); expect(r[1].state).toBe("pre");
  });
});
describe("Navigation (V5)", () => {
  it("breit genau neun Bereiche in der vereinbarten Reihenfolge (V6.2), schmal genau die fünf vereinbarten Ziele", () => { expect(AREAS.map((a) => a.t)).toEqual(["Heute", "Live", "Ligen", "News", "Meine Tipps", "Analysen", "Community", "Creator", "Profil"]); expect(new Set(AREAS.map((a) => a.id)).size).toBe(9); expect(TABS.map((t) => t.t)).toEqual(["Heute", "Meine Tipps", "Analysen", "Community", "Profil"]); });
  it("jeder Link führt auf eine vorhandene Seite", () => {
    const links = [...AREAS.map((a) => a.h), ...AREAS.flatMap((a) => a.match), ...MORE.map((m) => m.h), ...leagueGroups().flatMap((g) => [...g.top, ...g.rest].map(() => "/ligen"))];
    for (const h of links) { const seg = h.split("?")[0].split("/").filter(Boolean)[0]; expect(seg === undefined || existsSync(join(__dirname, "..", "app", seg)), h).toBe(true); }
  });
  it("aktiver Bereich: eigene Adresse vor Zuordnung, auch bei Direktlinks", () => {
    const want: [string, string][] = [["/", "heute"], ["/spiel/eng.1%3A1", "heute"], ["/live", "live"], ["/ligen", "ligen"], ["/ligen/eng.1", "ligen"], ["/team/eng.1/1", "ligen"], ["/nachrichten", "news"], ["/news", "profil"], ["/meine-tipps", "tipps"], ["/analysen", "analysen"], ["/bilanz", "analysen"], ["/tippspiel", "community"], ["/creator", "creator"], ["/analysen/mehr", "analysen"], ["/einstellungen", "profil"], ["/demo/e/fb1", "heute"], ["/ganz-anders", "heute"]];
    for (const [p, id] of want) expect(activeArea(p), p).toBe(id);
  });
  it("Analysen: genau die fünf Unterpunkte, jeder führt auf eine Seite, Werkzeuge zählen zu „Weitere Werkzeuge“", () => {
    expect(SUB.analysen.map((s) => s.t)).toEqual(["Spiele", "Modellgüte", "Wochenrückblick", "Modellwerte", "Weitere Werkzeuge"]);
    for (const s of SUB.analysen) expect(existsSync(join(__dirname, "..", "app", ...s.h.split("/").filter(Boolean), "page.tsx")) || existsSync(join(__dirname, "..", "app", s.h.split("/").filter(Boolean)[0], "page.tsx")), s.h).toBe(true);
    const want: [string, string | undefined][] = [["/analysen", "spiele"], ["/bilanz", "guete"], ["/rueckblick", "rueckblick"], ["/analysen/werkzeuge", "werte"], ["/analysen/mehr", "mehr"], ["/value", "mehr"], ["/value/x", "mehr"], ["/chat", "mehr"], ["/scheine", "mehr"]];
    for (const [p, id] of want) expect(activeSub("analysen", p), p).toBe(id);
    expect(activeSub("heute", "/")).toBeUndefined();
  });
  it("Host-Einträge sind markiert", () => { expect(MORE.filter((m) => m.hostOnly).map((m) => m.h).sort()).toEqual(["/admin", "/admin/moderation", "/betreiber", "/host"]); });
  it("Wettbewerbe als Gruppen je Sportart, alle sieben Sportarten bleiben sichtbar", () => {
    const g = leagueGroups(); expect(g.map((x) => x.sport)).toEqual(["fussball", "eishockey", "basketball", "mma", "boxen", "tennis", "esport"]);
    expect(g[0].top[0].slug).toBe("ger.1"); expect(g[0].top.length + g[0].rest.length).toBeGreaterThan(30); expect(g[1].top.map((l) => l.slug)).toEqual(["nhl", "ger.del", "ger.del2"]); expect(g[2].top.map((l) => l.slug)).toEqual(["nba"]);
    expect(g[3].top.map((l) => l.slug)).toEqual(["ufc", "pfl", "oktagon"]); expect(g[4].top.map((l) => l.slug)).toEqual(["boxen"]); expect(g[5].top.map((l) => l.slug)).toEqual(["atp", "wta"]); expect(g[6].top).toEqual([]);
  });
});
describe("Ansicht als Free oder Premium (nur Host)", () => {
  it("nicht-Host bekommt nie eine Überschreibung", () => { expect(effectiveView(false, "free")).toBeNull(); expect(effectiveView(false, "premium")).toBeNull(); });
  it("Host: Free nur bei ausdrücklichem free, sonst Premium", () => { expect(effectiveView(true, "free")).toBe("free"); expect(effectiveView(true, undefined)).toBe("premium"); expect(parseView("<x>")).toBe("premium"); });
});
describe("News mit Bild und Auszug", () => {
  const art = (o: object) => ({ id: 1, headline: "T", published: "2026-12-18T23:03:32Z", links: { web: { href: "https://www.espn.com/a" } }, ...o });
  it("übernimmt nur ESPN-Bilder (https) und kürzt den Auszug", () => {
    const r = parseNews({ articles: [art({ images: [{ url: "https://a.espncdn.com/photo/x.jpg" }], description: "x".repeat(400) })] });
    expect(r[0].image).toBe("https://a.espncdn.com/photo/x.jpg"); expect(r[0].teaser!.length).toBe(240);
  });
  it("entfernt Auszeichnung aus Überschrift und Auszug", () => {
    const r = parseNews({ articles: [art({ headline: "Sieg <b>in</b> letzter Minute", description: "<p>Der Treffer fiel <i>spät</i>.</p> Mehr dazu im Bericht nach dem Spiel." })] });
    expect(r[0].headline).toBe("Sieg in letzter Minute"); expect(r[0].teaser).toBe("Der Treffer fiel spät . Mehr dazu im Bericht nach dem Spiel.");
  });
  it("verwirft fremde, unsichere oder fehlende Bilder", () => {
    for (const u of ["http://a.espncdn.com/x.jpg", "https://evil.com/espncdn.com/x.jpg", "https://espncdn.com.evil.com/x.jpg", "javascript:alert(1)", undefined]) expect(safeImage(u)).toBe("");
    expect(parseNews({ articles: [art({ images: [{ url: "https://evil.com/x.jpg" }] })] })[0].image).toBeUndefined();
  });
});
describe("Flaggen", () => { it("kennt Länder, sonst Ball", () => { expect(flagOf("Deutschland")).toBe("🇩🇪"); expect(flagOf("Unbekannt")).toBe("⚽"); }); });
describe("Live-Vorrang", () => { it("laufende Spiele kommen bei Überlauf zuerst", () => {
  const ms = [...Array.from({ length: 35 }, (_, i) => M(`p${i}`, "pre", `2026-12-20T18:${String(i).padStart(2, "0")}:00Z`)), M("live", "in", "2026-12-20T19:30:00Z")];
  const r = liveCandidates(ms, NOW); expect(r[0].id).toBe("live"); expect(r).toHaveLength(30);
}); });
import { parseRss, DE_FEEDS } from "../lib/providers/rss";
describe("RSS deutsche News", () => {
  const f = DE_FEEDS[0];
  const item = (o: { title?: string; link?: string; img?: string; date?: string; desc?: string } = {}) => `<item><title>${o.title ?? "Bayern gewinnt klar"}</title><link>${o.link ?? "https://www.sportschau.de/fussball/a.html"}</link><description>${o.desc ?? "&lt;b&gt;Ein längerer Kurztext&lt;/b&gt; zum Spiel am Samstag"}</description><pubDate>${o.date ?? "Sat, 19 Dec 2026 20:15:00 +0100"}</pubDate><content:encoded><![CDATA[<a href="x"><img src="${o.img ?? "https://images.sportschau.de/a.jpg"}" alt="x"></a><br/>Text]]></content:encoded></item>`;
  it("liest Titel, Link, Bild, Zeit und bereinigten Kurztext", () => {
    const r = parseRss(`<rss><channel>${item()}</channel></rss>`, f);
    expect(r[0]).toMatchObject({ headline: "Bayern gewinnt klar", url: "https://www.sportschau.de/fussball/a.html", image: "https://images.sportschau.de/a.jpg", published: "2026-12-19T19:15:00.000Z", source: "Sportschau (ARD)" });
    expect(r[0].teaser).toBe("Ein längerer Kurztext zum Spiel am Samstag");
  });
  it("verwirft fremde Links, http, fremde Bildhosts und ungültige Daten", () => {
    expect(parseRss(`<rss>${item({ link: "https://evil.com/x" })}${item({ link: "http://www.sportschau.de/x" })}${item({ date: "kaputt" })}${item({ title: "" })}</rss>`, f)).toEqual([]);
    expect(parseRss(`<rss>${item({ img: "https://evil.com/i.jpg" })}</rss>`, f)[0].image).toBeUndefined();
    expect(parseRss(`<rss>${item({ img: "https://images.sportschau.de.evil.com/i.jpg" })}</rss>`, f)[0].image).toBeUndefined();
  });
  it("entfernt Tags aus Titeln und dedupliziert", () => {
    const r = parseRss(`<rss>${item({ title: "&lt;script&gt;x&lt;/script&gt;Hallo" })}${item()}</rss>`, f);
    expect(r).toHaveLength(1); expect(r[0].headline).toBe("x Hallo");
  });
});
describe("RSS Härtung", () => {
  const f = DE_FEEDS[0];
  it("lehnt javascript:, user@host und kaputtes XML ohne Hänger ab", () => {
    const it = (l: string) => `<item><title>Titel hier</title><link>${l}</link><pubDate>Sat, 19 Dec 2026 20:15:00 +0100</pubDate></item>`;
    expect(parseRss(it("javascript:alert(1)") + it("https://sportschau.de@evil.com/x"), f)).toEqual([]);
    const t0 = Date.now(); parseRss("<item>".repeat(100000), f); parseRss(`<item><title>${"<".repeat(500000)}</title>`, f);
    expect(Date.now() - t0).toBeLessThan(1500);
  });
});
