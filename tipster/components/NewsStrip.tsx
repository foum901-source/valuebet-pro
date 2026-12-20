import Link from "@/components/Link";
import Age from "@/components/Age";
import { readMine } from "@/lib/mine";
import { dedupeNews, newsKey } from "@/lib/news";
import { visibleSports } from "@/lib/prefs";
import { DE_SPORTS, deNewsStamped } from "@/lib/providers/rss";
import { sportLabel } from "@/lib/sport";
/** Drei aktuelle Meldungen als kompakte Zeilen am Ende des Sporttags, passend zur persönlichen Sportauswahl (die erste eigene Sportart mit deutscher Quelle).
 *  Jede Zeile öffnet die Meldung in der App. Quelle, Zeitpunkt und Abruf stehen dabei. Fällt die Quelle aus oder gibt es keine, erscheint nichts. */
export default async function NewsStrip() {
  const { mine } = await readMine(), sport = visibleSports(mine).find((k) => DE_SPORTS.includes(k));
  if (!sport) return null;
  let r: Awaited<ReturnType<typeof deNewsStamped>>;
  try { r = await deNewsStamped(sport); } catch { return null; }
  const items = dedupeNews(r.items), pick = [...items.filter((n) => n.image).slice(0, 3), ...items.filter((n) => !n.image)].slice(0, 3);
  if (!pick.length) return null;
  return (<section className="v-blk" aria-label="Nachrichten" data-news-sport={sport}><div className="v-blk-h">Nachrichten{sport !== "fussball" ? ` · ${sportLabel(sport)}` : ""}<Link href={`/nachrichten?s=${sport}`} className="n" style={{ color: "var(--pk)", fontWeight: 600 }}>Alle ansehen</Link></div>
    {pick.map((n) => (<Link key={n.id} href={`/nachrichten?s=${sport}&m=${newsKey(n.id)}`} prefetch={false} className="v-newsrow">
      {n.image && <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" width={64} height={44} />}
      <span><b>{n.headline}</b><small>{n.source} · <Age iso={n.published} label="" /></small></span></Link>))}
    <div className="v-src" style={{ padding: "0 12px 10px" }}><Age iso={r.fetchedAt} label="Abgerufen" maxMinutes={30} /></div></section>);
}
