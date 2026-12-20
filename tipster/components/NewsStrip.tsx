import Link from "next/link";
import Age from "@/components/Age";
import { deNewsStamped } from "@/lib/providers/rss";
/** Drei aktuelle deutsche Meldungen mit Bild auf der Startseite. Fällt die Quelle aus, erscheint nichts (kein Platzhalter-Inhalt). */
export default async function NewsStrip() {
  let items: Awaited<ReturnType<typeof deNewsStamped>>["items"] = [];
  try { items = (await deNewsStamped()).items; } catch { return null; }
  const pick = [...items.filter((n) => n.image).slice(0, 3), ...items.filter((n) => !n.image)].slice(0, 3);
  if (!pick.length) return null;
  return (<section aria-label="Fußball-News aus Deutschland"><div className="row"><h2>Fußball-News</h2><Link href="/nachrichten?l=de" className="more">Alle News ›</Link></div>
    <div className="newsstrip">{pick.map((n) => (<a key={n.id} href={n.url} target="_blank" rel="noopener noreferrer" className="card news">
      {n.image && <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="newsimg" />}
      <b className="newsh">{n.headline}</b><div className="row mu newst"><span>Quelle: {n.source}</span><Age iso={n.published} label="" /></div></a>))}</div></section>);
}
