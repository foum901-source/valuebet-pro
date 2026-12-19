import Link from "next/link";
import { Top, Badge } from "@/components/Ui";
import Age from "@/components/Age";
import { newsStamped, LEAGUES } from "@/lib/providers/espn";
export const revalidate = 600;
const SHOW = ["eng.1", "ger.1", "esp.1", "ita.1", "fra.1", "uefa.champions", "ger.2", "ger.3"];
export default async function Nachrichten({ searchParams }: { searchParams: Promise<{ l?: string }> }) {
  const { l } = await searchParams, slug = SHOW.includes(l ?? "") ? (l as string) : "eng.1";
  const lg = LEAGUES.find((x) => x.slug === slug)!;
  let items: Awaited<ReturnType<typeof newsStamped>>["items"] = [], err = "", fetchedAt = "";
  try { const r = await newsStamped(slug); items = r.items; fetchedAt = r.fetchedAt; } catch (e) { err = (e as Error).message; }
  return (<>
    <Top />
    <div className="hero"><small>Fußball-News · {lg.country}</small><h1>{lg.name}</h1></div>
    <div className="chips" style={{ marginBottom: 10 }}>{SHOW.map((s) => <Link key={s} href={`/nachrichten?l=${s}`} className={`chip ${s === slug ? "hoch" : ""}`}>{LEAGUES.find((x) => x.slug === s)?.name}</Link>)}</div>
    <div className="note" style={{ marginBottom: 10 }}><Badge t="LIVE" /> Nur Überschrift, Quelle, Zeit und Link. Die Texte lesen Sie beim Anbieter. Quelle: ESPN. {fetchedAt && <Age iso={fetchedAt} label="Abgerufen" maxMinutes={30} />}</div>
    {err && <div className="note"><Badge t="NICHT VERFÜGBAR" /> News konnten nicht geladen werden ({err}).</div>}
    {!err && !items.length && <div className="note">Zurzeit keine Meldungen von der Quelle.</div>}
    {items.map((n) => (
      <a key={n.id} href={n.url} target="_blank" rel="noopener noreferrer" className="card">
        <b>{n.headline}</b>
        <div className="row mu" style={{ marginTop: 6 }}><span>{n.byline ?? "ESPN"}</span><Age iso={n.published} label="" /></div>
      </a>))}
  </>);
}
