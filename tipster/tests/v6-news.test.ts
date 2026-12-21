import { describe, expect, it } from "vitest";
import { isNewsKey, newsKey, newsSports, newsTabs, pickNews, relatedNews, teamTokens } from "../lib/news";
import { DE_FEEDS, DE_SPORTS, feedsFor, parseRss } from "../lib/providers/rss";
import { SPORTS, type SportKey } from "../lib/sport";

describe("Nachrichten in der App: Schlüssel einer Meldung", () => {
  it("ist stabil, kurz und nur aus Kleinbuchstaben und Ziffern", () => {
    const k = newsKey("sportschau:https://www.sportschau.de/fussball/a.html");
    expect(k).toBe(newsKey("sportschau:https://www.sportschau.de/fussball/a.html"));
    expect(k).toMatch(/^[0-9a-z]{12}$/);
    expect(isNewsKey(k)).toBe(true);
  });
  it("unterscheidet viele ähnliche Adressen", () => {
    const keys = new Set(Array.from({ length: 5000 }, (_, i) => newsKey(`kicker:https://www.kicker.de/meldung-${i}/artikel`)));
    expect(keys.size).toBe(5000);
  });
  it("nimmt aus der Adresse nur gültige Schlüssel an", () => {
    for (const v of [undefined, "", "abc", "ABCDEFGHIJKL", "../../etc/pass", "<script>xyz12", "a".repeat(13), 123456789012, ["a"]]) expect(isNewsKey(v)).toBe(false);
  });
});
describe("Nachrichten in der App: Quellen je Sportart", () => {
  it("jede deutsche Quelle ist eindeutig, per https erreichbar und nennt erlaubte Zielseiten", () => {
    expect(new Set(DE_FEEDS.map((f) => f.id)).size).toBe(DE_FEEDS.length);
    for (const f of DE_FEEDS) { expect(f.url.startsWith("https://")).toBe(true); expect(f.linkHosts.length).toBeGreaterThan(0); expect(f.name.length).toBeGreaterThan(2); }
  });
  it("deutsche Quellen gibt es für Fußball, Eishockey, Basketball, Tennis und Boxen, nicht für MMA und E-Sport", () => {
    expect([...DE_SPORTS].sort()).toEqual(["basketball", "boxen", "eishockey", "fussball", "tennis"]);
    expect(feedsFor("fussball").map((f) => f.id)).toEqual(["sportschau"]); // kicker seit V6.2 abgeschaltet (Vorbehalt Text und Data Mining)
    expect(feedsFor("mma")).toEqual([]);
  });
  it("eine Meldung trägt die Sportart ihres Feeds", () => {
    const f = feedsFor("eishockey")[0];
    const r = parseRss(`<rss><channel><item><title>Derby geht in die Verlängerung</title><link>https://www.sportschau.de/eishockey/a.html</link><pubDate>Sun, 20 Dec 2026 18:19:14 +0100</pubDate><description>Ein Kurztext, der lang genug ist.</description></item></channel></rss>`, f);
    expect(r[0]).toMatchObject({ sport: "eishockey", source: "Sportschau (ARD)", published: "2026-12-20T17:19:14.000Z" });
  });
  it("Reiter: zuerst Deutschland, dann die Wettbewerbe von ESPN; Sportarten ohne Quelle haben keine", () => {
    expect(newsTabs("fussball", DE_SPORTS).map((t) => t.id)).toEqual(["de", "eng.1", "ger.1", "esp.1", "ita.1", "fra.1", "uefa.champions", "ger.2"]);
    expect(newsTabs("eishockey", DE_SPORTS).map((t) => [t.id, t.label, t.kind])).toEqual([["de", "Deutschland", "de"], ["nhl", "NHL", "espn"]]);
    expect(newsTabs("tennis", DE_SPORTS).map((t) => t.id)).toEqual(["de", "atp", "wta"]);
    expect(newsTabs("mma", DE_SPORTS).map((t) => t.id)).toEqual(["ufc"]);
    expect(newsTabs("esport", DE_SPORTS)).toEqual([]);
    expect(newsSports(DE_SPORTS)).toEqual(["fussball", "eishockey", "basketball", "mma", "boxen", "tennis"]);
  });
});
describe("Nachrichten in der App: welche Sportart und welcher Reiter gelten", () => {
  const all = SPORTS.map((s) => s.key);
  it("ohne Angabe gilt die erste sichtbare Sportart mit Quelle", () => {
    expect(pickNews(undefined, undefined, all, DE_SPORTS)).toMatchObject({ sport: "fussball", tab: { id: "de" } });
    expect(pickNews(undefined, undefined, ["esport", "eishockey"] as SportKey[], DE_SPORTS)).toMatchObject({ sport: "eishockey", tab: { id: "de" } });
  });
  it("eine ausdrücklich gewählte Sportart gilt auch außerhalb der eigenen Auswahl", () => {
    expect(pickNews("tennis", undefined, ["fussball"], DE_SPORTS)).toMatchObject({ sport: "tennis" });
  });
  it("ältere Adressen mit nur einem Wettbewerb bleiben gültig", () => {
    expect(pickNews(undefined, "eng.1", all, DE_SPORTS)).toMatchObject({ sport: "fussball", tab: { id: "eng.1", kind: "espn" } });
    expect(pickNews(undefined, "nhl", ["fussball"], DE_SPORTS)).toMatchObject({ sport: "eishockey", tab: { id: "nhl" } });
    expect(pickNews(undefined, "de", all, DE_SPORTS)).toMatchObject({ sport: "fussball", tab: { id: "de" } });
  });
  it("Ungültiges wird ignoriert", () => {
    expect(pickNews("<script>", "kaputt", all, DE_SPORTS)).toMatchObject({ sport: "fussball", tab: { id: "de" } });
    expect(pickNews("esport", undefined, all, DE_SPORTS)).toMatchObject({ sport: "fussball" }); // E-Sport hat keine Quelle
    expect(pickNews(["tennis"], { l: 1 }, all, DE_SPORTS)).toMatchObject({ sport: "fussball" });
  });
  it("hat keine sichtbare Sportart eine Quelle, gibt es nichts zu zeigen", () => {
    expect(pickNews(undefined, undefined, ["esport"] as SportKey[], DE_SPORTS)).toBeNull();
  });
});
describe("Nachrichten in der App: weitere Meldungen zum selben Verein", () => {
  const tokens = teamTokens(["FC Mittelberg", "FC Nordstadt", "Seestadt", "Waldau"]);
  const items = ["Aufstellung: Mittelberg ohne Kapitän gegen Nordstadt", "Seestadt verlängert mit Trainer", "Mittelberg meldet ausverkauftes Stadion", "Liga bestätigt den Spielplan", "Nordstadt holt Verteidiger", "Mittelberg testet im Winter", "Mittelberg plant Umbau"].map((headline) => ({ headline }));
  it("findet Meldungen mit demselben eindeutig erkannten Verein, ohne die Meldung selbst und höchstens drei", () => {
    const r = relatedNews(items[0], items, tokens);
    expect(r.map((x) => x.headline)).toEqual(["Mittelberg meldet ausverkauftes Stadion", "Nordstadt holt Verteidiger", "Mittelberg testet im Winter"]);
  });
  it("ohne erkannten Verein gibt es keine", () => {
    expect(relatedNews(items[3], items, tokens)).toEqual([]);
  });
});
