import Link from "next/link";
import { getToday } from "@/lib/data";
import { Top } from "@/components/Ui";
import LeagueNav from "@/components/LeagueNav";
import { SIcon } from "@/components/SportIcon";
import { leagueGroups } from "@/lib/navtree";
export const revalidate = 120;
/** Übersicht der Wettbewerbe. Schmal steht hier die gegliederte Liste selbst; breit steht sie links daneben und hier die meistgenutzten Wettbewerbe mit der Zahl der Spiele. */
export default async function Ligen() {
  const t = await getToday(), bad = (t.errors ?? []).filter((e) => !e.includes("Tabelle nicht verfügbar")).join(" "), n = (slug: string, name: string) => (bad.includes(name) ? "–" : String(t.matches.filter((m) => m.slug === slug).length));
  const groups = leagueGroups();
  return (<>
    <Top updatedAt={t.updatedAt} />
    <div className="hero"><small>Ligen und Tabellen</small><h1>Alle Wettbewerbe</h1><p>Spielplan und Tabelle je Wettbewerb. Die Zahl zeigt die Spiele der nächsten 7 Tage, ein Strich heißt: Quelle gerade nicht erreichbar.</p></div>
    <div className="v-only-narrow"><LeagueNav /></div>
    <div className="v-only-wide">{groups.map((g) => <section key={g.sport} id={g.sport} data-sport={g.sport}><h2 style={{ display: "flex", alignItems: "center", gap: 8 }}><SIcon n={g.sport} size={20} />{g.label}</h2>
      {g.top.length ? <div className="v-links">{g.top.map((l) => <Link key={l.slug} href={`/ligen/${l.slug}`} className="v-link"><span><b>{l.name}</b><small>{l.country} · {n(l.slug, l.name)} Spiele</small></span><span className="go"><SIcon n="chev" size={18} /></span></Link>)}</div>
        : <div className="note">Für {g.label} ist noch keine Datenquelle angebunden. Anbieter und Rechte werden geprüft. <Link href={`/demo?s=${g.sport}`} style={{ fontWeight: 600 }}>Im Demo-Sportabend ansehen</Link></div>}</section>)}</div>
  </>);
}
