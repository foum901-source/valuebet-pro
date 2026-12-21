import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { matchDay } from "@/lib/matchLink";
import { getMatch, getToday } from "@/lib/data";
import { Top, Badge, pct } from "@/components/Ui";
import Age from "@/components/Age";
import VoteBox from "@/components/VoteBox";
import { RecentTrack } from "@/components/Saved";
import MatchFacts from "@/components/MatchFacts";
import Bell from "@/components/Bell";
import { LiveStamp } from "@/components/LiveScore";
import { TipBox, Reactions } from "@/components/Social";
import MatchCommunity from "@/components/social/MatchCommunity";
import MatchLive from "@/components/MatchLive";
import AnalyseView from "@/components/AnalyseView";
import { Tabs, type TabDef } from "@/components/Tabs";
import { Box, KV, PeriodTable, Src, StatBars, Timeline } from "@/components/parts";
import { timelineOf } from "@/components/MatchPane";
import { rest, dbReady } from "@/lib/db";
import { isGuest } from "@/lib/guest";
import GuestNote from "@/components/GuestNote";
import { vorherSorted, statusText, type VorherRow } from "@/lib/vorher";
import { lineupsStamped, LEAGUES as ESPN_LEAGUES } from "@/lib/providers/espn";
import { analyse } from "@/lib/analyse";
import { sportOfSlug, teamResult, toEv, stateOf, hadShootout } from "@/lib/ev";
import { freshen } from "@/lib/fresh";
import { logosOn } from "@/lib/media";
import { TZ_COOKIE, validTz } from "@/lib/tz";
export const revalidate = 120;
/** Match Center: oben Beteiligte, Stand, Phase und Datenstand, darunter die Änderung seit dem letzten Besuch, dann Reiter. Angeboten werden nur Module, für die es Daten gibt. */
export default async function Spiel({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ d?: string | string[]; tab?: string | string[] }> }) {
  const { id } = await params;
  let key = id;
  try { key = decodeURIComponent(id); } catch { notFound(); }
  const sp = await searchParams, day = matchDay(sp.d);
  // Links aus der Tagesansicht enthalten den UTC-Tag. Alte Links bleiben lesbar.
  const m0 = day ? await getMatch(key, day) : (await getToday()).matches.find((x) => x.id === key);
  if (!m0) notFound();
  const guest = await isGuest(), tz = validTz((await cookies()).get(TZ_COOKIE)?.value), nowIso = new Date().toISOString();
  const fr = await freshen([m0]), m = fr.matches[0], md = m.model;
  const [slug, eventId = ""] = m.id.split(":");
  const league = ESPN_LEAGUES.find((l) => l.slug === slug), isSoccer = (league?.sport ?? "soccer").startsWith("soccer"), source = league?.source ?? "ESPN", sport = sportOfSlug(slug);
  let lu: Awaited<ReturnType<typeof lineupsStamped>>["data"] = null, luErr = "", luAt = "";
  if (isSoccer && source === "ESPN") { try { const r = await lineupsStamped(slug, eventId); lu = r.data; luAt = r.fetchedAt; } catch (e) { luErr = (e as Error).message; } }
  let vorher: VorherRow[] = [];
  if (m.state !== "pre" && dbReady()) { try { vorher = vorherSorted(await rest<VorherRow[]>(`predictions?fixture_id=eq.${encodeURIComponent(m.id)}&market=eq.Ergebnis&source=eq.modell&select=selection,model_prob,status&limit=10`)); } catch { /* ohne gespeicherte Vorhersage zeigen wir nichts */ } }
  // Zustand immer über evStatus: Bei der Quelle heißt auch ein verlegtes Spiel "post". Abrufzeit: frischer Abruf, sonst die echte Zeit des Tagesstands, sonst unbekannt.
  const st = stateOf(m), running = st === "live" || st === "pause" || st === "post";
  const ev = toEv(m, fr.at.get(m.id) ?? m.asOf ?? "", { logos: logosOn(guest) }), tl = timelineOf(m), res = running && (sport === "fussball" || sport === "eishockey" || sport === "basketball") ? teamResult(sport, m.lines, hadShootout(m)) : null;
  const team = (tid?: string) => (tid && /^\d{1,8}$/.test(tid) && source === "ESPN" ? `/team/${slug}/${tid}` : undefined);
  const tabs: TabDef[] = [{ key: "ueberblick", label: "Überblick", node: <>
    {running && isSoccer && <Box title="Spielverlauf" id="verlauf">{tl.length ? <Timeline items={tl} /> : <div className="mu">Die Quelle meldet für dieses Spiel noch keine Tore oder Karten.</div>}<Src>Tore und Karten laut {source}. Stand und Verlauf kommen aus demselben Abruf; ändert sich der Stand, lädt die Seite beides neu.</Src></Box>}
    {res && (sport === "fussball" || sport === "eishockey" || sport === "basketball") && <Box title={sport === "basketball" ? "Viertel" : sport === "eishockey" ? "Drittel" : "Abschnitte"}><PeriodTable r={res} names={[m.home, m.away]} sport={sport} /></Box>}
    {running && !res && !isSoccer && <Box title="Spielabschnitte"><div className="mu">Die Quelle liefert für dieses Spiel keine Ergebnisse je Abschnitt.</div></Box>}
    <Box><KV k="Wettbewerb" v={`${m.league}${m.country ? ` · ${m.country}` : ""}`} />{m.venue && <KV k="Spielort" v={m.venue} />}{md?.ranks && <KV k="Tabelle" v={`Platz ${md.ranks.home} gegen Platz ${md.ranks.away} (von ${md.ranks.teams})`} />}<KV k="Datenquelle" v={source} /></Box>
    <LiveStamp />
    {!guest && st === "pre" && <Bell fixture={m.id} kickoff={m.kickoff} />}
    {isSoccer && <MatchFacts m={m} part="notiz" />}
  </> }];
  if (isSoccer || (m.stats?.length ?? 0) > 0) tabs.push({ key: "statistik", label: "Statistik", node: <>
    {m.stats?.length ? <Box title="Dieses Spiel"><StatBars stats={m.stats.map((s) => ({ label: s.label, a: s.home, b: s.away, av: s.hv, bv: s.av }))} /><Src>Mannschaftswerte laut {source}. Chancenqualität (xG) liefert die Quelle nicht.</Src></Box>
      : running ? <div className="note" style={{ marginBottom: 12 }}><Badge t="NICHT VERFÜGBAR" /> Für dieses Spiel liefert die Quelle keine Mannschaftsstatistik.</div> : <div className="note" style={{ marginBottom: 12 }}>Statistik zum Spiel gibt es ab dem Anpfiff, sofern die Quelle sie liefert.</div>}
    {isSoccer && <MatchFacts m={m} part="form" />}
  </> });
  if (isSoccer) tabs.push({ key: "aufstellung", label: "Aufstellung", node: <>
    {source !== "ESPN" ? <div className="note"><Badge t="NICHT VERFÜGBAR" /> Für diesen Wettbewerb ist die Aufstellung nicht angebunden.</div>
      : lu ? <>{(["home", "away"] as const).map((k) => lu![k] && <div key={k} className="card"><b>{k === "home" ? m.home : m.away}{lu![k]!.formation ? ` · ${lu![k]!.formation}` : ""}</b><div className="mu" style={{ marginTop: 6 }}>{lu![k]!.starters.map((p) => `${p.no ? p.no + " " : ""}${p.name}${p.pos ? ` (${p.pos})` : ""}`).join(", ")}</div></div>)}
        <div className="mu" style={{ fontSize: 12 }}>Quelle: ESPN · <Age iso={luAt} label="Abgerufen" maxMinutes={10} /></div></>
      : <div className="note"><Badge t="NICHT VERFÜGBAR" /> {luErr ? `Die Quelle hat die Aufstellung nicht geliefert (${luErr}).` : "Aufstellung noch nicht veröffentlicht oder von der Quelle nicht geliefert."} Quelle: ESPN{luAt && <> · <Age iso={luAt} label="Abgefragt" maxMinutes={10} /></>}</div>}
  </> });
  tabs.push({ key: "analyse", label: "Analyse", node: <>
    {st === "pre" ? <AnalyseView id={m.id} a={analyse(m, source)} stand={`Tabelle von ${source}, aus dem Zwischenspeicher, stündlich erneuert`} />
      : <Box an title="Analyse gibt es nur vor dem Spiel">Nach dem Anpfiff rechnet die App nicht neu. Die Tabelle der Quelle kann das laufende oder beendete Spiel schon enthalten, eine neue Rechnung wäre dann keine Vorhersage mehr.{vorher.length === 0 && <> Für dieses Spiel liegt keine vor Beginn gespeicherte Vorhersage vor.</>}</Box>}
    {vorher.length > 0 && <Box title={st === "post" ? "Vorher gesagt und danach geprüft" : "Vor dem Spiel gespeichert"}>{vorher.map((r) => <KV key={r.selection} k={`${r.selection} · ${statusText(r.status)}`} v={pct(Number(r.model_prob))} />)}<Src>Diese Werte wurden vor Spielbeginn gespeichert und danach nicht verändert. Quelle: eigenes Tormodell, nicht validiert.</Src></Box>}
    {md && st === "pre" && md.picks.some((p) => p.market !== "Ergebnis") && <Box title="Weitere Modellwerte">{md.picks.filter((p) => p.market !== "Ergebnis").map((p) => <KV key={p.id} k={`${p.market}: ${p.pick}`} v={pct(p.prob)} />)}<Src>{md.kind === "basketball" ? "Basketball-Modell aus Saison-Punkteschnitt, nicht validiert." : `Poisson-Modell · erwartete Tore ${md.lh.toFixed(2)} : ${md.la.toFixed(2)}`} · Stichprobe {md.sample} Spiele · Datenqualität {md.quality}.</Src></Box>}
    {isSoccer && <MatchFacts m={m} part="modell" />}
  </> });
  tabs.push({ key: "community", label: "Community", node: guest ? <GuestNote /> : <>
    {isSoccer && <><h2>Community gegen Modell</h2><VoteBox fixture={m.id} home={m.home} away={m.away} model={md ? (() => { const g = (k: string) => Math.round((md.picks.find((p) => p.pick === k)?.prob ?? 0) * 100); return { H: g("Heimsieg"), D: g("Unentschieden"), A: g("Auswärtssieg") }; })() : undefined} /></>}
    {md && md.kind !== "basketball" && <a className="more" href={`/api/karte?f=${encodeURIComponent(m.id)}`} target="_blank" rel="noopener">Teilen-Karte öffnen (Bild zum Speichern)</a>}
    <Reactions fixture={m.id} />
  </> });
  const tab = typeof sp.tab === "string" ? sp.tab : undefined;
  return (<>
    <Top />
    <RecentTrack item={{ id: m.id, title: `${m.home} – ${m.away}`, kickoff: m.kickoff }} />
    <MatchLive e={ev} tz={tz} nowIso={nowIso} source={source} hrefA={team(m.homeId)} hrefB={team(m.awayId)} events={m.events?.map((e) => ({ min: e.min, label: e.label, player: e.player, side: e.side, shootout: e.shootout }))} />
    {/* Tipp direkt unter dem Spielkopf: ein Tipp auf den Ausgang speichert (V6.2, eine Berührung auf dieser Seite). */}
    {!guest && isSoccer && m.model && st === "pre" && <section className="v-tipnow" aria-label="Tippspiel"><h2 className="v-h2">Dein Tipp</h2><TipBox fixture={m.id} home={m.home} away={m.away} open kickoff={m.kickoff} /></section>}
    {/* Community direkt unter den wichtigsten Spielinformationen (V7.1), für jede Sportart, auch ohne Kommentare. */}
    {guest ? <><h2 className="v-h2" id="kommentare">Was sagst du zum Spiel?</h2><GuestNote what="Kommentare und Fan-Duelle" /></> : <MatchCommunity fixture={m.id} home={m.home} away={m.away} state={st === "live" || st === "pause" ? "in" : st === "post" ? "post" : "pre"} noDraw={sport !== "fussball"} dayHint={m.kickoff.slice(0, 10).replaceAll("-", "")} />}
    <Tabs tabs={tabs} initial={tab} />
  </>);
}
