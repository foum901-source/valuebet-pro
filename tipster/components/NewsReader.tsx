import Link from "@/components/Link";
import type { ReactNode } from "react";
import Age from "@/components/Age";
import { ExtButton } from "@/components/Ext";
import ReaderFocus from "@/components/ReaderFocus";
import { SIcon } from "@/components/SportIcon";
import { sportLabel, type SportKey } from "@/lib/sport";
export type ReadItem = { key: string; id: string; headline: string; teaser?: string; image?: string; url: string; published: string; source: string; sport: SportKey };
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
/** Kurzname der Quelle für den Knopf ("ESPN · Autor" wird zu "ESPN"). */
const short = (s: string) => s.split(" · ")[0].replace(/\s*\(.*\)$/, "");
/** Eine fremde Meldung innerhalb der App (V6.2): nur Überschrift, Quelle und Zeitpunkt. Kurztext und Bild der Quelle zeigen wir nicht, die Rechte daran sind nicht geklärt. Den ganzen Artikel gibt es nur bei der Quelle,
 *  und dorthin geht es erst nach ausdrücklicher Bestätigung. Quelle, Veröffentlichung und Datenstand (Abruf) sind immer sichtbar.
 *  explicit: von der Person geöffnet (schmal ersetzt sie dann die Liste). Sonst zeigt die breite Ansicht nur die erste Meldung als Vorauswahl. */
export default function NewsReader({ item, explicit, when, fetchedAt, listHref, match, related }: { item: ReadItem; explicit: boolean; when: string; fetchedAt: string; listHref: string; match?: ReactNode; related: { href: string; headline: string; source: string }[] }) {
  return (<article className="v-read" data-sport={item.sport} aria-labelledby="nr-h">
    {explicit && <ReaderFocus k={item.key} />}
    <Link href={listHref} scroll={false} prefetch={false} className="bk"><SIcon n="back" size={18} />Alle Meldungen</Link>
    <div className="in">
      <div className="v-read-src"><SIcon n={item.sport} /><span>{sportLabel(item.sport)}</span><span>·</span><span>{item.source}</span><span>·</span><span>{when}</span></div>
      <h2 id="nr-h" tabIndex={-1}>{item.headline}</h2>
      <p className="tx mu">Den Text der Meldung zeigen wir nicht in der App: Die Rechte daran liegen bei {short(item.source)}. Hier stehen Überschrift, Quelle und Zeitpunkt, den ganzen Artikel gibt es bei der Quelle.</p>
      {match && <><h3>Dazu in der App</h3>{match}</>}
      {related.length > 0 && <><h3>Weitere Meldungen dazu</h3>{related.map((r) => <Link key={r.href} href={r.href} scroll={false} prefetch={false} className="v-newsrow"><span><b>{r.headline}</b><small>{r.source}</small></span></Link>)}</>}
      <div className="ext"><ExtButton url={item.url} name={short(item.source)} className="btn">Ganzen Artikel bei {short(item.source)} lesen</ExtButton>
        <small>Das öffnet eine fremde Seite ({host(item.url)}), aber erst nach deiner Bestätigung.</small></div>
      <div className="v-src">Quelle: {item.source}. Veröffentlicht {when}. Die Überschrift stammt aus dem Feed der Quelle, ohne Formatierung und bei Überlänge gekürzt. Wir schreiben nichts dazu. <Age iso={fetchedAt} label="Abgerufen" maxMinutes={30} /></div>
    </div>
  </article>);
}
