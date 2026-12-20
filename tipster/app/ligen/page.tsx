import Link from "next/link";
import { LEAGUES, getToday } from "@/lib/data";
import { Top } from "@/components/Ui";
import { flagOf } from "@/lib/flags";
export const revalidate = 120;
const TOP = ["ger.1", "eng.1", "esp.1", "ita.1", "fra.1", "uefa.champions", "uefa.europa", "ger.2", "ger.3", "nhl", "nba"];
const OPEN = new Set(["Deutschland", "England"]);
export default async function Ligen() {
  const t = await getToday(), bad = (t.errors ?? []).filter((e) => !e.includes("Tabelle nicht verfügbar")).join(" "), n = (slug: string, name: string) => bad.includes(name) ? "–" : String(t.matches.filter((m) => m.slug === slug).length);
  const countries = [...new Set(LEAGUES.map((l) => l.country))];
  const tops = TOP.map((s) => LEAGUES.find((l) => l.slug === s)).filter((l): l is NonNullable<typeof l> => !!l);
  return (<>
    <Top updatedAt={t.updatedAt} />
    <div className="hero"><small>Ligen und Tabellen</small><h1>Alle Wettbewerbe</h1><p>Spielplan und Tabelle je Liga. Die Zahl zeigt die Spiele der nächsten 7 Tage; „–“ heißt: Quelle gerade nicht erreichbar.</p></div>
    <h2>Top-Ligen</h2>
    <div className="tiles">{tops.map((l) => <Link key={l.slug} href={`/ligen/${l.slug}`} className="tile"><span className="flag">{flagOf(l.country)}</span><b>{l.name}</b><small>{l.country} · {n(l.slug, l.name)} Spiele</small></Link>)}</div>
    <h2>Nach Land</h2>
    {countries.map((c) => (<details key={c} className="card mx country" open={OPEN.has(c)}><summary><span className="flag">{flagOf(c)}</span> <b>{c}</b> <span className="mu">· {LEAGUES.filter((l) => l.country === c).length}</span></summary>
      <div className="dt">{LEAGUES.filter((l) => l.country === c).map((l) => <Link key={l.slug} href={`/ligen/${l.slug}`} className="lrow"><b>{l.name}</b><span className="mu">{n(l.slug, l.name)} Spiele ›</span></Link>)}</div></details>))}
  </>);
}
