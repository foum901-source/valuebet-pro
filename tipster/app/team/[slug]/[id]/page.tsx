import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { LEAGUES, getLeague, getToday, type Match } from "@/lib/data";
import { scheduleStamped, standings } from "@/lib/providers/espn";
import { formOf } from "@/lib/formh2h";
import { Crest } from "@/components/Crest";
import EventList from "@/components/EventList";
import { TeamStar } from "@/components/Teams";
import { Top } from "@/components/Ui";
import { KV } from "@/components/parts";
import { byLocalDay } from "@/lib/days";
import { sportOfSlug, toEv, stateOf } from "@/lib/ev";
import { isGuest } from "@/lib/guest";
import { logosOn } from "@/lib/media";
import { TZ_COOKIE, validTz, ymdIn } from "@/lib/tz";
export const revalidate = 300;
/** Vereinsprofil: Tabellenplatz, kommende Spiele über alle angebundenen Wettbewerbe (mit Glocke) und die letzten Ergebnisse. Erreichbar über Vereinsname oder Wappen in Tabelle und Match Center. */
export default async function Team({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params, l = LEAGUES.find((x) => x.slug === slug);
  if (!l || l.source || !/^\d{1,8}$/.test(id)) notFound();
  const tz = validTz((await cookies()).get(TZ_COOKIE)?.value), guest = await isGuest(), logos = logosOn(guest), now = new Date(), today = ymdIn(now, tz), sport = sportOfSlug(slug);
  const [st, league, week] = await Promise.all([l.cup ? [] : standings(slug).catch(() => []), getLeague(slug, 31, -1), getToday().catch(() => null)]);
  const row = st.find((s) => s.id === id), mine = (m: Match) => m.homeId === id || m.awayId === id, any = league.matches.find(mine);
  // Unbekannte Nummern lösen keinen eigenen Abruf bei der Quelle aus: Der Saisonspielplan wird nur für Vereine geladen, die in Tabelle oder Spielplan dieser Liga vorkommen.
  if (!row && !any) notFound();
  const sched = await scheduleStamped(slug, id).catch(() => null);
  const name = row?.team ?? (any ? (any.homeId === id ? any.home : any.away) : sched?.games.find((g) => g.homeId === id)?.home ?? sched?.games.find((g) => g.awayId === id)?.away);
  if (!name) notFound();
  const logo = logos ? row?.logo ?? (any ? (any.homeId === id ? any.homeLogo : any.awayLogo) : undefined) : undefined;
  // Teamnummern gelten nur innerhalb derselben Sportart; andere Wettbewerbe derselben Sportart zählen dazu (zum Beispiel Pokal und Europapokal).
  const seen = new Set<string>(), next = [...league.matches, ...(week?.matches ?? []).filter((m) => sportOfSlug(m.slug) === sport)].filter((m) => mine(m) && stateOf(m) !== "post" && ymdIn(new Date(m.kickoff), tz) >= today && !seen.has(m.id) && !!seen.add(m.id));
  const blocks = byLocalDay(next.map((m) => toEv(m, m.asOf ?? "", { logos })), tz, today, ymdIn), form = sched ? formOf(sched.games, id, 5).reverse() : [];
  return (<>
    <Top />
    <div className="hero" data-sport={sport}><div style={{ display: "flex", alignItems: "center", gap: 14 }}><Crest name={name} logo={logo} size="lg" /><div style={{ minWidth: 0 }}><small><Link href={`/ligen/${slug}`} style={{ color: "inherit" }}>{l.name} · {l.country}</Link></small><h1>{name}</h1></div><span style={{ marginLeft: "auto" }}><TeamStar team={name} big /></span></div></div>
    {row && <section className="v-box"><KV k="Tabelle" v={row.rank ? `Platz ${row.rank} von ${st.length}` : "ohne Platzierung"} /><KV k="Spiele" v={row.gp} />{row.pts !== undefined && <KV k="Punkte" v={row.pts} />}<KV k={sport === "basketball" ? "Punkte (erzielt : kassiert)" : "Tore"} v={`${row.gf}:${row.ga}`} /><Link href={`/ligen/${slug}?tab=tabelle`} prefetch={false} className="more" style={{ marginTop: 8 }}>Ganze Tabelle ansehen</Link></section>}
    <h2>Kommende Spiele</h2>
    {blocks.length ? <EventList blocks={blocks} tz={tz} nowIso={now.toISOString()} showComp /> : <div className="v-empty"><b>Keine kommenden Spiele in den Daten</b>{league.error ? `Der Spielplan konnte nicht geladen werden (${league.error}).` : "In den nächsten 30 Tagen steht für diesen Verein nichts im Spielplan."}</div>}
    <div className="v-src" style={{ marginBottom: 16 }}>Abdeckung: {l.name} für 30 Tage, andere angebundene Wettbewerbe für 7 Tage. Verlegungen erscheinen, sobald die Quelle sie meldet.</div>
    <h2>Letzte Ergebnisse</h2>
    {form.length ? <section className="v-box">{form.map((f, i) => <div key={i} className="v-kv"><span>{new Date(f.date).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", timeZone: tz })} · {f.home ? "Heim" : "Auswärts"} gegen {f.opp}</span><b className="sp">{f.score} <span className={`badge${f.res === "S" ? " ok" : f.res === "N" ? " no" : ""}`}>{f.res === "S" ? "Sieg" : f.res === "N" ? "Niederlage" : "Unentschieden"}</span></b></div>)}<div className="v-src">Die letzten beendeten Spiele aus dem Spielplan von {l.name}, neuestes zuerst. Quelle ESPN.</div></section>
      : <div className="note">Für diesen Verein liefert die Quelle gerade keine beendeten Spiele aus dem Spielplan dieser Saison.</div>}
  </>);
}
