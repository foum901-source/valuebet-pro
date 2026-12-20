import Link from "@/components/Link";
import { getToday } from "@/lib/data";
import { Top } from "@/components/Ui";
import LeagueNav from "@/components/LeagueNav";
import { SIcon } from "@/components/SportIcon";
import ScopeBar from "@/components/ScopeBar";
import { readMine } from "@/lib/mine";
import { leagueGroups } from "@/lib/navtree";
import { allOn, inMine } from "@/lib/prefs";
export const revalidate = 120;
/** Übersicht der Wettbewerbe. Schmal steht hier die gegliederte Liste selbst; breit steht sie links daneben und hier die meistgenutzten Wettbewerbe mit der Zahl der Spiele. */
export default async function Ligen({ searchParams }: { searchParams: Promise<{ alle?: string }> }) {
  const { mine } = await readMine(), all = allOn(mine, (await searchParams).alle === "1");
  const t = await getToday(), bad = (t.errors ?? []).filter((e) => !e.includes("Tabelle nicht verfügbar")).join(" "), n = (slug: string, name: string) => (bad.includes(name) ? "–" : String(t.matches.filter((m) => m.slug === slug).length));
  // Persönliche Sportauswahl: zuerst nur die eigenen Sportarten. Über den Schalter bleiben alle erreichbar.
  const groups = leagueGroups().filter((g) => all || inMine(g.sport, mine));
  return (<>
    <Top updatedAt={t.updatedAt} />
    <div className="hero"><small>Ligen und Tabellen</small><h1>{mine && !all ? "Deine Wettbewerbe" : "Alle Wettbewerbe"}</h1><p>Spielplan und Tabelle je Wettbewerb. Die Zahl zeigt die Spiele der nächsten 7 Tage, ein Strich heißt: Quelle gerade nicht erreichbar.</p></div>
    <ScopeBar mine={mine} all={all} hrefAll="/ligen?alle=1" hrefMine="/ligen" />
    <div className="v-only-narrow"><LeagueNav /></div>
    <div className="v-only-wide">{groups.map((g) => <section key={g.sport} id={g.sport} data-sport={g.sport}><h2 style={{ display: "flex", alignItems: "center", gap: 8 }}><SIcon n={g.sport} size={20} />{g.label}</h2>
      {g.top.length ? <div className="v-links">{g.top.map((l) => <Link key={l.slug} href={`/ligen/${l.slug}`} className="v-link"><span><b>{l.name}</b><small>{l.country} · {n(l.slug, l.name)} Spiele</small></span><span className="go"><SIcon n="chev" size={18} /></span></Link>)}</div>
        : <div className="note">Für {g.label} ist noch keine Datenquelle angebunden. Anbieter und Rechte werden geprüft. <Link href={`/demo?s=${g.sport}`} style={{ fontWeight: 600 }}>Im Demo-Sportabend ansehen</Link></div>}</section>)}</div>
  </>);
}
