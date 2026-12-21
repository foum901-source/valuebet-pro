import Link from "@/components/Link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { LEAGUES, getLeague, why } from "@/lib/data";
import { tennisRanking, type RankRow, standings } from "@/lib/providers/espn";
import LeagueTable from "@/components/LeagueTable";
import EventList from "@/components/EventList";
import { FavStar } from "@/components/Fav";
import { SIcon } from "@/components/SportIcon";
import { Top } from "@/components/Ui";
import { byLocalDay, inWindow } from "@/lib/days";
import { sportOfSlug, toEv } from "@/lib/ev";
import { isGuest } from "@/lib/guest";
import { logosOn } from "@/lib/media";
import { TZ_COOKIE, validTz, ymdIn } from "@/lib/tz";
const SPAN = 30;
/** Ein Abschnitt des Spielplans. Der erste Abschnitt kommt sofort, der Rest wird nachgeliefert, ohne dass jemand weiterblättern muss. Doppelte Spiele an der Grenze fallen heraus. */
async function Days({ slug, tz, logos, from, n, skip, tail }: { slug: string; tz: string; logos: boolean; from: number; n: number; skip: string[]; tail?: { count: number; last: string | null; gaps: number } }) {
  const t = await getLeague(slug, n, from), now = new Date(), today = ymdIn(now, tz), seen = new Set(skip);
  const ms = inWindow(t.matches, tz, today, SPAN, seen, ymdIn);
  const blocks = byLocalDay(ms.map((m) => toEv(m, m.asOf ?? "", { logos })), tz, today, ymdIn);
  // gaps: Tage, die nicht geladen werden konnten (ein ganzer ausgefallener Abschnitt zählt mit allen seinen Tagen). Mit Lücken gibt es keine Aussage "keine Spiele".
  const last = [tail?.last, ms.at(-1)?.kickoff].filter((x): x is string => !!x).sort().at(-1), total = (tail?.count ?? 0) + ms.length, gaps = (tail?.gaps ?? 0) + (t.error ? n : t.failedDays ?? 0);
  return (<>
    {t.error && <div className="note" style={{ marginBottom: 12 }}><b>Ladefehler:</b> {t.error}. Das heißt nicht, dass keine Spiele stattfinden.</div>}
    <EventList blocks={blocks} tz={tz} nowIso={now.toISOString()} />
    {tail ? <div className="v-src" style={{ marginBottom: 16 }}>{gaps > 0 ? `Der Spielplan ist unvollständig geladen: ${gaps} von ${SPAN + 2} abgefragten Tagen fehlen. ${total ? `Geladen sind ${total} Spiele.` : "Geladen ist kein Spiel."} Das heißt nicht, dass an den fehlenden Tagen nichts stattfindet.`
        : total ? `${total} ${total === 1 ? "Termin" : "Termine"} in den nächsten ${SPAN} Tagen. Letzter Termin in den Daten: ${new Date(last!).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", timeZone: tz })}. Spätere Spieltage sind noch nicht veröffentlicht oder liegen hinter dem Zeitraum.` : `Keine Spiele in den nächsten ${SPAN} Tagen (Pause oder Spielplan noch nicht veröffentlicht).`}</div>
      : <Suspense fallback={<div className="v-blk" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="v-skel" />)}</div>}><Days slug={slug} tz={tz} logos={logos} from={from + n} n={SPAN + 1 - from - n} skip={[...seen]} tail={{ count: ms.length, last: ms.at(-1)?.kickoff ?? null, gaps }} /></Suspense>}
  </>);
}
export default async function Liga({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string }> }) {
  const tz = validTz((await cookies()).get(TZ_COOKIE)?.value), { slug } = await params, { tab } = await searchParams, l = LEAGUES.find((x) => x.slug === slug);
  if (!l) notFound();
  // Kampfsport, Tennis und TheSportsDB-Wettbewerbe haben keine Tabelle
  const tennis = slug === "atp" || slug === "wta", solo = ["mma", "boxen"].includes(sportOfSlug(slug)) || l.source === "TheSportsDB";
  const showTable = tab === "tabelle" && !solo, guest = await isGuest(), logos = logosOn(guest);
  let st: Awaited<ReturnType<typeof standings>> = [], stErr = "";
  let rk: { rows: RankRow[]; fetchedAt: string } | null = null;
  if (showTable && tennis) { try { rk = await tennisRanking(slug); } catch (e) { stErr = why(e); } }
  else if (showTable && !l.cup) { try { st = await standings(slug); } catch (e) { stErr = why(e); } }
  return (<>
    <Top />
    <div className="hero" data-sport={sportOfSlug(slug)}><small style={{ display: "flex", alignItems: "center", gap: 6 }}><SIcon n={sportOfSlug(slug)} size={16} />{l.country}</small><h1>{l.name}</h1>{l.source && <p>Datenquelle: {l.source} ({l.source === "TheSportsDB" ? "freie Community-Datenbank, ohne Live-Stand, Ergebnisse erst nach Eintrag durch Freiwillige" : "freie Community-Quelle, Live-Stand nur grob"})</p>}</div>
    <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}><div className="v-sw" style={{ flex: 1 }}><Link href={`/ligen/${slug}`} className={showTable ? "" : "on"} aria-current={showTable ? undefined : "page"}>Spiele</Link>{!solo && <Link href={`/ligen/${slug}?tab=tabelle`} className={showTable ? "on" : ""} aria-current={showTable ? "page" : undefined}>{tennis ? "Weltrangliste" : "Tabelle"}</Link>}</div><FavStar slug={slug} /></div>
    {showTable && tennis ? (<>
      {stErr && <div className="note"><b>NICHT VERFÜGBAR:</b> Die Weltrangliste konnte nicht geladen werden ({stErr}).</div>}
      {rk && (rk.rows.length ? <div className="v-blk"><div className="v-blk-h">Weltrangliste {l.name}<span className="n">Top {rk.rows.length}</span></div>
        <table className="v-rank"><thead><tr><th>Platz</th><th>Name</th><th>Land</th><th>Punkte</th></tr></thead><tbody>{rk.rows.map((r) => <tr key={r.rank + r.name}><td>{r.rank}{r.prev && r.prev !== r.rank ? <small className={r.prev > r.rank ? "up" : "down"}>{r.prev > r.rank ? ` ▲${r.prev - r.rank}` : ` ▼${r.rank - r.prev}`}</small> : null}</td><td>{r.name}</td><td>{r.country ?? "–"}</td><td>{r.points?.toLocaleString("de-DE") ?? "–"}</td></tr>)}</tbody></table>
        <div className="v-src">Quelle: ESPN, abgerufen {new Date(rk.fetchedAt).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: tz })} Uhr, alle 12 Stunden erneuert. Pfeile: Veränderung zur vorherigen Wertung.</div></div>
        : <div className="note">Die Quelle liefert gerade keine Weltrangliste.</div>)}
    </>) : showTable ? (<>
      {stErr && <div className="note"><b>NICHT VERFÜGBAR:</b> Die Tabelle konnte nicht geladen werden ({stErr}).</div>}
      {l.cup && <div className="note">Pokal und Turnier: kein Tabellenformat.</div>}
      {!stErr && !l.cup && <LeagueTable st={st} slug={l.source ? undefined : slug} logos={logos} stamp={<div className="v-src">Quelle: {l.source ?? "ESPN"}. Die Tabelle kommt aus dem Zwischenspeicher und wird stündlich erneuert. Bei mehreren Gruppen ist die Reihenfolge selbst sortiert und nicht offiziell. Ein Tipp auf den Verein öffnet sein Profil.</div>} />}
    </>) : <Days slug={slug} tz={tz} logos={logos} from={-1} n={11} skip={[]} />}
  </>);
}
