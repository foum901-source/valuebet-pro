/** Öffentliche RSS-Feeds deutscher Fußball-Medien. Nur Titel, Kurztext, Bild und Link zur Quelle; kein Artikeltext, keine KI-Zusammenfassung.
 *  Alles aus dem Feed ist nicht vertrauenswürdig: Länge begrenzt, HTML entfernt, Links und Bilder nur von erlaubten Hosts über https. */
import { unstable_cache } from "next/cache";
export type RssFeed = { id: string; name: string; url: string; linkHosts: string[]; imageHosts: string[] };
// Nur für lokale Tests: RSS_BASE=http://localhost:<Port>/rss lädt zwei erfundene Testfeeds und benennt sie auch so, damit erfundene Überschriften nie unter dem Namen eines echten Mediums erscheinen. Andere Adressen werden ignoriert.
const TEST = /^http:\/\/localhost:\d{2,5}\/[a-z]+$/.test(process.env.RSS_BASE ?? "") ? process.env.RSS_BASE : "";
export const DE_FEEDS: RssFeed[] = TEST ? [
  { id: "t1", name: "Testquelle 1 (lokal)", url: `${TEST}/t1`, linkHosts: ["sportschau.de"], imageHosts: ["images.sportschau.de"] },
  { id: "t2", name: "Testquelle 2 (lokal)", url: `${TEST}/t2`, linkHosts: ["kicker.de"], imageHosts: [] },
] : [
  { id: "sportschau", name: "Sportschau (ARD)", url: "https://www.sportschau.de/fussball/index~rss2.xml", linkHosts: ["sportschau.de"], imageHosts: ["images.sportschau.de", "images.ndr.de"] },
  { id: "kicker", name: "kicker", url: "https://newsfeed.kicker.de/news/fussball", linkHosts: ["kicker.de"], imageHosts: [] },
];
export type RssItem = { id: string; headline: string; teaser?: string; image?: string; url: string; published: string; source: string };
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
    out.push({ id: `${feed.id}:${url}`, headline, teaser: teaser || undefined, image: image || undefined, url, published: new Date(t).toISOString(), source: feed.name });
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
/** Alle deutschen Feeds, gemischt nach Zeit. Ein ausgefallener Feed wird gemeldet, die anderen bleiben sichtbar. */
export const deNewsStamped = unstable_cache(async () => {
  const res = await Promise.allSettled(DE_FEEDS.map(load));
  const items = res.flatMap((r) => (r.status === "fulfilled" ? r.value : [])).sort((a, b) => b.published.localeCompare(a.published));
  const errors = res.flatMap((r, i) => (r.status === "rejected" ? [`${DE_FEEDS[i].name}: nicht erreichbar`] : []));
  return { items, errors, fetchedAt: new Date().toISOString() };
}, ["de-news-stamped"], { revalidate: 600 });
