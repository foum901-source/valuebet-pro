import Link from "next/link";
import Age from "@/components/Age";
import { deNewsStamped } from "@/lib/providers/rss";
/** Drei aktuelle Meldungen als kompakte Zeilen am Ende des Sporttags. Sie verdrängen die Ergebnisliste nicht und entfallen im Live-Filter. Fällt die Quelle aus, erscheint nichts. */
export default async function NewsStrip() {
  let items: Awaited<ReturnType<typeof deNewsStamped>>["items"] = [];
  try { items = (await deNewsStamped()).items; } catch { return null; }
  const pick = [...items.filter((n) => n.image).slice(0, 3), ...items.filter((n) => !n.image)].slice(0, 3);
  if (!pick.length) return null;
  return (<section className="v-blk" aria-label="Nachrichten"><div className="v-blk-h">Nachrichten<Link href="/nachrichten" className="n" style={{ color: "var(--pk)", fontWeight: 600 }}>Alle ansehen</Link></div>
    {pick.map((n) => (<a key={n.id} href={n.url} target="_blank" rel="noopener noreferrer" className="v-newsrow">
      {n.image && <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" width={64} height={44} />}
      <span><b>{n.headline}</b><small>{n.source} · <Age iso={n.published} label="" /></small></span></a>))}</section>);
}
