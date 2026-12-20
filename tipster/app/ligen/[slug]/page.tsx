import Link from "next/link";
import { notFound } from "next/navigation";
import { LEAGUES, getLeague, type Match } from "@/lib/data";
import { standings } from "@/lib/providers/espn";
import LeagueTable from "@/components/LeagueTable";
import { flagOf } from "@/lib/flags";
import { Top, MatchRow } from "@/components/Ui";
import { cookies } from "next/headers";
import { TZ_COOKIE, validTz } from "@/lib/tz";
import { LiveStamp } from "@/components/LiveScore";
const dayLabel = (iso: string, tz: string) => new Date(iso).toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "long", timeZone: tz });
const dayKey = (iso: string, tz: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: tz });
const RANGES = [7, 14, 30];
export default async function Liga({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tage?: string; tab?: string }> }) {
  const tz = validTz((await cookies()).get(TZ_COOKIE)?.value), { slug } = await params, { tage, tab } = await searchParams, l = LEAGUES.find((x) => x.slug === slug);
  if (!l) notFound();
  const days = RANGES.includes(Number(tage)) ? Number(tage) : 14;
  const showTable = tab === "tabelle";
  let st: Awaited<ReturnType<typeof standings>> = [], stErr = "", stAt = "";
  if (showTable && !l.cup) { try { st = await standings(slug); stAt = new Date().toISOString(); } catch (e) { stErr = (e as Error).message; } }
  const t = showTable ? { matches: [] as Match[], updatedAt: new Date().toISOString(), error: undefined as string | undefined } : await getLeague(slug, days);
  const groups = new Map<string, typeof t.matches>();
  t.matches.forEach((m) => groups.set(dayKey(m.kickoff, tz), [...(groups.get(dayKey(m.kickoff, tz)) ?? []), m]));
  return (<>
    <Top updatedAt={t.updatedAt} />
    <LiveStamp />
    <div className="hero"><small>{flagOf(l.country)} {l.country}</small><h1>{l.name}</h1>{l.source && <p>Datenquelle: {l.source} (freie Community-Quelle, Live-Stand nur grob)</p>}</div>
    <div className="seg"><Link href={`/ligen/${slug}`} className={showTable ? "" : "on"}>Spiele</Link><Link href={`/ligen/${slug}?tab=tabelle`} className={showTable ? "on" : ""}>Tabelle</Link></div>
    {showTable ? (<>
      {stErr && <div className="note"><b>NICHT VERFÜGBAR:</b> Die Tabelle konnte nicht geladen werden ({stErr}).</div>}
      {l.cup && <div className="note">Pokal und Turnier: kein Tabellenformat.</div>}
      {!stErr && !l.cup && <LeagueTable st={st} stamp={<div className="mu" style={{ marginTop: 8 }}>Quelle: {l.source ?? "ESPN"}. Die Daten können bis zu 1 Std. alt sein (Seite erstellt {new Date(stAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: tz })} Uhr). Bei mehreren Gruppen ist die Reihenfolge selbst sortiert und nicht offiziell.</div>} />}
    </>) : (<>
      <div className="seg">{RANGES.map((r) => <Link key={r} href={`/ligen/${slug}?tage=${r}`} className={r === days ? "on" : ""}>{r} Tage</Link>)}</div>
      <div className="mu" style={{ margin: "6px 0 10px" }}>{t.matches.length} Spiele in den nächsten {days} Tagen</div>
      {t.error && <div className="note">NICHT VERFÜGBAR: {t.error}</div>}
      {[...groups.entries()].map(([k, ms]) => (<div key={k}><h3 className="lg">{dayLabel(ms[0].kickoff, tz)}</h3>{ms.map((m) => <MatchRow key={m.id} m={m} showLeague={false} />)}</div>))}
      {!t.matches.length && !t.error && <div className="note">Keine Spiele im Zeitraum (Pause oder Spielplan noch nicht veröffentlicht).</div>}
    </>)}
  </>);
}
