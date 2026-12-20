import Link from "next/link";
import { Top, Badge } from "@/components/Ui";
import Age from "@/components/Age";
import { newsStamped, LEAGUES } from "@/lib/providers/espn";
import { deNewsStamped } from "@/lib/providers/rss";
export const revalidate = 600;
const SHOW = ["eng.1", "ger.1", "esp.1", "ita.1", "fra.1", "uefa.champions", "ger.2"];
export default async function Nachrichten({ searchParams }: { searchParams: Promise<{ l?: string }> }) {
  const { l } = await searchParams, de = l === undefined || l === "de", slug = SHOW.includes(l ?? "") ? (l as string) : "ger.1";
  const lg = LEAGUES.find((x) => x.slug === slug)!;
  let items: Awaited<ReturnType<typeof newsStamped>>["items"] = [], err = "", fetchedAt = "";
  let deItems: Awaited<ReturnType<typeof deNewsStamped>>["items"] = [], deErrs: string[] = [];
  if (de) { try { const r = await deNewsStamped(); deItems = r.items; deErrs = r.errors; fetchedAt = r.fetchedAt; } catch (e) { err = (e as Error).message; } }
  else { try { const r = await newsStamped(slug); items = r.items; fetchedAt = r.fetchedAt; } catch (e) { err = (e as Error).message; } }
  return (<>
    <Top />
    <div className="hero"><small>Fußball-News · {de ? "Deutschland" : lg.country}</small><h1>{de ? "Aus Deutschland" : lg.name}</h1></div>
    <div className="scroll"><Link href="/nachrichten?l=de" className={`pill ${de ? "on" : ""}`}>🇩🇪 Deutschland</Link>{SHOW.map((s) => <Link key={s} href={`/nachrichten?l=${s}`} className={`pill ${!de && s === slug ? "on" : ""}`}>{LEAGUES.find((x) => x.slug === s)?.name}</Link>)}</div>
    <div className="note" style={{ margin: "4px 0 12px" }}>{!err && (de ? deItems : items).length > 0 && <Badge t="LIVE" />} {de ? "Überschrift und Kurztext von Sportschau (ARD) und kicker, Bilder nur von der Sportschau. Den ganzen Artikel liest du dort." : "Titelbild, Überschrift und Kurztext liefert ESPN (Englisch). Den ganzen Artikel liest du bei ESPN."} {fetchedAt && <Age iso={fetchedAt} label="Abgerufen" maxMinutes={30} />}</div>
    {err && <div className="note"><Badge t="NICHT VERFÜGBAR" /> News konnten nicht geladen werden ({err}).</div>}
    {deErrs.map((e) => <div key={e} className="note"><Badge t="NICHT VERFÜGBAR" /> {e}</div>)}
    {!err && !(de ? deItems : items).length && <div className="note">Zurzeit keine Meldungen von der Quelle.</div>}
    <div className="grid2">{deItems.map((n) => (
      <a key={n.id} href={n.url} target="_blank" rel="noopener noreferrer" className="card news">
        {n.image && <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="newsimg" />}
        <b className="newsh">{n.headline}</b>
        {n.teaser && <div className="mu newst">{n.teaser}</div>}
        <div className="row mu" style={{ marginTop: 8 }}><span>Quelle: {n.source}</span><Age iso={n.published} label="" /></div>
      </a>))}{items.map((n) => (
      <a key={n.id} href={n.url} target="_blank" rel="noopener noreferrer" className="card news">
        {n.image && <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="newsimg" />}
        <b className="newsh">{n.headline}</b>
        {n.teaser && <div className="mu newst">{n.teaser}</div>}
        <div className="row mu" style={{ marginTop: 8 }}><span>Quelle: ESPN{n.byline ? ` · von ${n.byline}` : ""}</span><Age iso={n.published} label="" /></div>
      </a>))}</div>
  </>);
}
