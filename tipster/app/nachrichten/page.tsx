import Link from "next/link";
import { Top, Badge } from "@/components/Ui";
import Age from "@/components/Age";
import { newsStamped, LEAGUES } from "@/lib/providers/espn";
export const revalidate = 600;
const SHOW = ["eng.1", "ger.1", "esp.1", "ita.1", "fra.1", "uefa.champions", "ger.2"];
export default async function Nachrichten({ searchParams }: { searchParams: Promise<{ l?: string }> }) {
  const { l } = await searchParams, slug = SHOW.includes(l ?? "") ? (l as string) : "ger.1";
  const lg = LEAGUES.find((x) => x.slug === slug)!;
  let items: Awaited<ReturnType<typeof newsStamped>>["items"] = [], err = "", fetchedAt = "";
  try { const r = await newsStamped(slug); items = r.items; fetchedAt = r.fetchedAt; } catch (e) { err = (e as Error).message; }
  return (<>
    <Top />
    <div className="hero"><small>Fußball-News · {lg.country}</small><h1>{lg.name}</h1></div>
    <div className="scroll">{SHOW.map((s) => <Link key={s} href={`/nachrichten?l=${s}`} className={`pill ${s === slug ? "on" : ""}`}>{LEAGUES.find((x) => x.slug === s)?.name}</Link>)}</div>
    <div className="note" style={{ margin: "4px 0 12px" }}><Badge t="LIVE" /> Titelbild, Überschrift und Kurztext liefert ESPN (Englisch). Den ganzen Artikel liest du bei ESPN. {fetchedAt && <Age iso={fetchedAt} label="Abgerufen" maxMinutes={30} />}</div>
    {err && <div className="note"><Badge t="NICHT VERFÜGBAR" /> News konnten nicht geladen werden ({err}).</div>}
    {!err && !items.length && <div className="note">Zurzeit keine Meldungen von der Quelle.</div>}
    <div className="grid2">{items.map((n) => (
      <a key={n.id} href={n.url} target="_blank" rel="noopener noreferrer" className="card news">
        {n.image && <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="newsimg" />}
        <b className="newsh">{n.headline}</b>
        {n.teaser && <div className="mu newst">{n.teaser}</div>}
        <div className="row mu" style={{ marginTop: 8 }}><span>Quelle: ESPN{n.byline ? ` · von ${n.byline}` : ""}</span><Age iso={n.published} label="" /></div>
      </a>))}</div>
  </>);
}
