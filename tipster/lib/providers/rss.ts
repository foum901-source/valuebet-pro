/** Öffentliche RSS-Feeds deutscher Sportmedien, je Sportart. Nur Titel, Kurztext, Bild und Link zur Quelle; kein Artikeltext, keine KI-Zusammenfassung
 *  (kicker behält sich Text und Data Mining ausdrücklich vor, bei den anderen Quellen ist es ungeklärt: siehe docs/SPORTS_DATA_SOURCES.md).
 *  Alles aus dem Feed ist nicht vertrauenswürdig: Länge begrenzt, HTML entfernt, Links und Bilder nur von erlaubten Hosts über https. */
import { unstable_cache } from "next/cache";
import type { SportKey } from "../sport";
export type RssFeed = { id: string; name: string; sport: SportKey; url: string; linkHosts: string[]; imageHosts: string[] };
// Nur für lokale Tests: RSS_BASE=http://localhost:<Port>/rss lädt drei erfundene Testfeeds und benennt sie auch so, damit erfundene Überschriften nie unter dem Namen eines echten Mediums erscheinen. Andere Adressen werden ignoriert.
// Ihre Links und Bilder zeigen auf reservierte Beispielnamen (".example"), die es im Netz nicht gibt: Ein Test ruft so nie eine echte Seite auf.
const TEST = /^http:\/\/localhost:\d{2,5}\/[a-z]+$/.test(process.env.RSS_BASE ?? "") ? process.env.RSS_BASE : "";
const ARD_IMG = ["images.sportschau.de", "images.ndr.de", "images.mdr.de"];
const ard = (sport: SportKey, path: string): RssFeed => ({ id: sport === "fussball" ? "sportschau" : `sportschau-${sport}`, name: "Sportschau (ARD)", sport, url: `https://www.sportschau.de/${path}/index~rss2.xml`, linkHosts: ["sportschau.de"], imageHosts: ARD_IMG });
export const DE_FEEDS: RssFeed[] = TEST ? [
  { id: "t1", name: "Testquelle 1 (lokal)", sport: "fussball", url: `${TEST}/t1`, linkHosts: ["quelle-eins.example"], imageHosts: ["bilder.quelle-eins.example"] },
  { id: "t2", name: "Testquelle 2 (lokal)", sport: "fussball", url: `${TEST}/t2`, linkHosts: ["quelle-zwei.example"], imageHosts: [] },
  { id: "t3", name: "Testquelle 3 (lokal)", sport: "eishockey", url: `${TEST}/t3`, linkHosts: ["quelle-drei.example"], imageHosts: ["bilder.quelle-drei.example"] },
] : [
  ard("fussball", "fussball"),
  // kicker ist seit V6.2 (20.12.2026) abgeschaltet: kicker behält sich Text und Data Mining ausdrücklich vor und untersagt automatisierten Zugriff ohne Erlaubnis (robots.txt).
  // Wieder einschalten nur mit schriftlicher Erlaubnis von kicker.
  // Feeds der übrigen Sportarten: Adressen am 20.12.2026 als RSS 2.0 abgerufen (Eishockey, Basketball, Tennis, Boxen). Für MMA und E-Sport bietet die Sportschau keinen Feed.
  ard("eishockey", "eishockey"), ard("basketball", "basketball"), ard("tennis", "tennis"), ard("boxen", "boxen"),
];
/** Sportarten, für die es mindestens eine deutsche Quelle gibt. */
export const DE_SPORTS: SportKey[] = [...new Set(DE_FEEDS.map((f) => f.sport))];
export const feedsFor = (sport: SportKey): RssFeed[] => DE_FEEDS.filter((f) => f.sport === sport);
export type RssItem = { id: string; headline: string; teaser?: string; image?: string; url: string; published: string; source: string; sport: SportKey };
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
  if (e[0] === "#") { const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) && n > 31 && n < 0x10ffff ? String.fromCodePoint(n) : " "; }
  return ENT[e.toLowerCase()] ?? m;
});
const cdata = (s: string) => s.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1");
const tag = (x: string, n: string) => { x = x.slice(0, 24000); const m = x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, "i")); return m ? cdata(m[1]) : ""; };
const strip = (s: string) => s.slice(0, 6000).replace(/<[^>]*>/g, " ");
/** Tags zweimal entfernen: Feeds liefern HTML oft als Entities (&lt;b&gt;), die nach dem Dekodieren wieder zu Tags würden. */
const text = (s: string, max: number) => strip(decode(strip(s))).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const okHost = (u: string, hosts: string[]) => { try { const x = new URL(u); return x.protocol === "https:" && hosts.some((h) => x.hostname === h || x.hostname.endsWith("." + h)) ? x.toString() : ""; } catch { return ""; } };
/** Items ohne Regex zerlegen (lineare Laufzeit); jedes Item höchstens 24 KB. */
function* items(x: string): Generator<string> {
  let i = 0, n = 0;
  while (n++ < 60) { const a = x.indexOf("<item", i); if (a < 0) return; const b = x.indexOf("</item>", a); if (b < 0) return; const g = x.indexOf(">", a); if (g >= 0 && g < b) yield x.slice(g + 1, Math.min(b, g + 1 + 24000)); i = b + 7; }
}
export function parseRss(xml: string, feed: RssFeed, limit = 12): RssItem[] {
  const out: RssItem[] = [], seen = new Set<string>();
  const src = xml.slice(0, 600_000);
  for (const it of items(src)) {
    const headline = text(tag(it, "title"), 200), url = okHost(decode(tag(it, "link").trim()), feed.linkHosts), t = Date.parse(tag(it, "pubDate").trim());
    if (!headline || !url || !Number.isFinite(t) || seen.has(url)) continue;
    const enc = tag(it, "content:encoded"), img = enc.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
    const image = img ? okHost(decode(img), feed.imageHosts) : "";
    let teaser = text(tag(it, "description") || enc, 240);
    if (teaser === headline || teaser.length < 25) teaser = "";
    seen.add(url);
    out.push({ id: `${feed.id}:${url}`, headline, teaser: teaser || undefined, image: image || undefined, url, published: new Date(t).toISOString(), source: feed.name, sport: feed.sport });
    if (out.length >= limit) break;
  }
  return out;
}
async function load(feed: RssFeed) {
  const r = await fetch(feed.url, { cache: "no-store", signal: AbortSignal.timeout(4000), headers: { accept: "application/rss+xml, application/xml, text/xml" } });
  if (!r.ok) throw new Error(`${feed.name}: HTTP ${r.status}`);
  const len = Number(r.headers.get("content-length") ?? 0);
  if (len > 3_000_000) throw new Error(`${feed.name}: Antwort zu groß`);
  return parseRss((await r.text()).slice(0, 600_000), feed, 15);
}
/** Die deutschen Feeds einer Sportart, gemischt nach Zeit. Ein ausgefallener Feed wird gemeldet, die anderen bleiben sichtbar. fetchedAt ist der Zeitpunkt des Abrufs (Datenstand). */
export const deNewsStamped = unstable_cache(async (sport: SportKey = "fussball") => {
  const feeds = feedsFor(sport), res = await Promise.allSettled(feeds.map(load));
  const items = res.flatMap((r) => (r.status === "fulfilled" ? r.value : [])).sort((a, b) => b.published.localeCompare(a.published));
  const errors = res.flatMap((r, i) => (r.status === "rejected" ? [`${feeds[i].name}: nicht erreichbar`] : []));
  return { items, errors, fetchedAt: new Date().toISOString() };
}, ["de-news-stamped-v2"], { revalidate: 600 });
