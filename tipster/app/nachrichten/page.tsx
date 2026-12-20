import Link from "next/link";
import { cookies } from "next/headers";
import { Top } from "@/components/Ui";
import Age from "@/components/Age";
import { SIcon } from "@/components/SportIcon";
import { getToday, why } from "@/lib/data";
import { sportOfSlug, stateOf } from "@/lib/ev";
import { matchHref } from "@/lib/matchLink";
import { dedupeNews, matchFor, pickLead, teamTokens, type TeamRef } from "@/lib/news";
import { newsStamped, LEAGUES } from "@/lib/providers/espn";
import { DE_FEEDS, deNewsStamped } from "@/lib/providers/rss";
import { TZ_COOKIE, validTz, whenIn } from "@/lib/tz";
const SHOW = ["eng.1", "ger.1", "esp.1", "ita.1", "fra.1", "uefa.champions", "ger.2"];
type Item = { id: string; headline: string; teaser?: string; image?: string; url: string; published: string; source: string };
/** Nachrichten: oben die neueste Meldung mit Bild als großer Aufmacher, darunter kompakte Meldungen mit Quelle, Zeitpunkt und der passenden Partie. Den Artikel selbst liest man bei der Quelle. */
export default async function Nachrichten({ searchParams }: { searchParams: Promise<{ l?: string }> }) {
  const { l } = await searchParams, de = l === undefined || l === "de", slug = SHOW.includes(l ?? "") ? (l as string) : "ger.1", lg = LEAGUES.find((x) => x.slug === slug)!;
  const tz = validTz((await cookies()).get(TZ_COOKIE)?.value);
  let raw: Item[] = [], err = "", fetchedAt = "", errs: string[] = [];
  try {
    if (de) { const r = await deNewsStamped(); raw = r.items; errs = r.errors; fetchedAt = r.fetchedAt; }
    else { const r = await newsStamped(slug); raw = r.items.map((n) => ({ id: n.id, headline: n.headline, teaser: n.teaser, image: n.image, url: n.url, published: n.published, source: n.byline ? `ESPN · ${n.byline}` : "ESPN" })); fetchedAt = r.fetchedAt; }
  } catch (e) { err = why(e); }
  const today = await getToday().catch(() => null), now = new Date();
  const refs: TeamRef[] = (today?.matches ?? []).filter((m) => sportOfSlug(m.slug) === "fussball").map((m) => ({ id: m.id, home: m.home, away: m.away, kickoff: m.kickoff, state: stateOf(m), href: matchHref(m) }));
  const tokens = teamTokens(refs.flatMap((m) => [m.home, m.away])), { lead, rest } = pickLead(dedupeNews(raw));
  const ev = (n: Item) => { const m = matchFor(n.headline, n.published, refs, tokens); return m ? <Link href={m.href} prefetch={false} className="v-evlink" aria-label={`Automatisch zugeordnete Partie: ${m.home} gegen ${m.away}`} title="Automatisch nach dem Vereinsnamen zugeordnet"><SIcon n="fussball" size={16} /><span>{m.home} gegen {m.away}</span><i>{m.state === "live" ? "läuft" : m.state === "pause" ? "Pause" : m.state === "post" ? "beendet" : m.state === "verlegt" ? "verlegt" : m.state === "abgesagt" ? "abgesagt" : whenIn(m.kickoff, tz, now)}</i></Link> : null; };
  return (<>
    <Top />
    <div className="hero"><small>Nachrichten · Fußball</small><h1>{de ? "Aus Deutschland" : lg.name}</h1></div>
    <div className="scroll" style={{ marginBottom: 12 }}><Link href="/nachrichten?l=de" className={`pill ${de ? "on" : ""}`}>Deutschland</Link>{SHOW.map((s) => <Link key={s} href={`/nachrichten?l=${s}`} className={`pill ${!de && s === slug ? "on" : ""}`}>{LEAGUES.find((x) => x.slug === s)?.name}</Link>)}</div>
    {err && <div className="note"><b>NICHT VERFÜGBAR:</b> Die Nachrichten konnten nicht geladen werden ({err}).</div>}
    {errs.map((e) => <div key={e} className="note" style={{ marginBottom: 8 }}><b>NICHT VERFÜGBAR:</b> {e}</div>)}
    {!err && !lead && <div className="v-empty"><b>Zurzeit keine Meldungen</b>Die Quelle liefert gerade nichts. Spielstände findest du unter Heute und Live.</div>}
    <div className="v-news">
    {lead && <article className="v-leadwrap"><a href={lead.url} target="_blank" rel="noopener noreferrer" className={`v-lead${lead.image ? "" : " noimg"}`}>
      {lead.image && <img src={lead.image} alt="" referrerPolicy="no-referrer" />}
      <span className="tx"><b>{lead.headline}</b>{lead.teaser && <span className="ts">{lead.teaser}</span>}<small>{lead.source} · <Age iso={lead.published} label="" /></small></span></a>{ev(lead)}</article>}
    {rest.length > 0 && <section className="v-blk" aria-label="Weitere Meldungen"><div className="v-blk-h">Weitere Meldungen<span className="n">{rest.length}</span></div>
      {rest.map((n) => <div key={n.id} className="v-nr"><a href={n.url} target="_blank" rel="noopener noreferrer" className="v-newsrow">
        {n.image ? <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" width={96} height={64} /> : <span className="ph" aria-hidden="true"><SIcon n="news" size={22} /></span>}
        <span><b>{n.headline}</b><small>{n.source} · <Age iso={n.published} label="" /></small></span></a>{ev(n)}</div>)}</section>}
    </div>
    <div className="v-src">{de ? `Überschrift, Kurztext und Bild kommen von ${DE_FEEDS.map((f) => f.name).join(" und ")}. Bilder liefert nur ${DE_FEEDS.filter((f) => f.imageHosts.length).map((f) => f.name).join(" und ") || "keine der Quellen"}.` : "Überschrift, Kurztext und Bild liefert ESPN (Englisch)."} Oben steht die neueste Meldung mit Bild, das ist keine Wertung der Redaktion. Die Partie unter einer Meldung wird automatisch nach dem Vereinsnamen in der Überschrift gewählt, und nur, wenn ihr Anstoß höchstens 36 Stunden von der Meldung entfernt liegt. Im Einzelfall kann eine andere Partie gemeint sein. {fetchedAt && <Age iso={fetchedAt} label="Abgerufen" maxMinutes={30} />}</div>
  </>);
}
