import { notFound } from "next/navigation";
import { matchDay } from "@/lib/matchLink";
import { getMatch, getToday } from "@/lib/data";
import { LocalTime } from "@/components/LocalTime";
import { Top, PickCard, MatchRow, Badge, pct } from "@/components/Ui";
import Age from "@/components/Age";
import VoteBox from "@/components/VoteBox";
import { RecentTrack } from "@/components/Saved";
import MatchFacts from "@/components/MatchFacts";
import Bell from "@/components/Bell";
import { LiveStamp } from "@/components/LiveScore";
import { TipBox, Reactions, Comments } from "@/components/Social";
import { rest, dbReady } from "@/lib/db";
import { isGuest } from "@/lib/guest";
import GuestNote from "@/components/GuestNote";
import { vorherSorted, statusText, type VorherRow } from "@/lib/vorher";
import { lineupsStamped, LEAGUES as ESPN_LEAGUES } from "@/lib/providers/espn";
export const revalidate = 120;
export default async function Spiel({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ d?: string | string[] }> }) {
  const { id } = await params;
  let key = id;
  try { key = decodeURIComponent(id); } catch { notFound(); }
  const day = matchDay((await searchParams).d);
  // Links aus der Tagesansicht enthalten den UTC-Tag. Alte Links bleiben lesbar.
  const m = day ? await getMatch(key, day) : (await getToday()).matches.find((x) => x.id === key);
  if (!m) notFound();
  const md = m.model, guest = await isGuest();
  const [slug, eventId = ""] = m.id.split(":");
  const league = ESPN_LEAGUES.find((l) => l.slug === slug);
  const sport = league?.sport ?? "soccer", isSoccer = sport.startsWith("soccer");
  const source = league?.source ?? "ESPN";
  let lu: Awaited<ReturnType<typeof lineupsStamped>>["data"] = null, luErr = "", luAt = "";
  if (isSoccer && source === "ESPN") { try { const r = await lineupsStamped(slug, eventId); lu = r.data; luAt = r.fetchedAt; } catch (e) { luErr = (e as Error).message; } }
  let vorher: VorherRow[] = [];
  if (m.state === "post" && dbReady()) { try { vorher = vorherSorted(await rest<VorherRow[]>(`predictions?fixture_id=eq.${encodeURIComponent(m.id)}&market=eq.Ergebnis&source=eq.modell&select=selection,model_prob,status&limit=10`)); } catch { /* ohne gespeicherte Vorhersage zeigen wir nichts */ } }
  return (
    <>
      <Top updatedAt={new Date().toISOString()} />
      <RecentTrack item={{ id: m.id, title: `${m.home} – ${m.away}`, kickoff: m.kickoff }} />
      <div className="hero"><small>{m.league} · <LocalTime iso={m.kickoff} mode="when" /></small><h1>{m.home} – {m.away}</h1></div>
      <MatchRow m={m} />
      <LiveStamp />
      {!guest && m.state === "pre" && <Bell fixture={m.id} />}
      {isSoccer && <MatchFacts m={m} />}
      {vorher.length > 0 && <><h2>Vorher gesagt</h2><div className="card">{vorher.map((r) => <div key={r.selection} className="row"><span>{r.selection} <span className="mu">· {statusText(r.status)}</span></span><b>{pct(Number(r.model_prob))}</b></div>)}<div className="mu" style={{ marginTop: 6 }}>Diese Werte wurden vor Spielbeginn gespeichert und danach nicht verändert. Quelle: eigenes Tormodell.</div></div></>}
      {!guest && isSoccer && m.model && <><h2>Tippspiel</h2><TipBox fixture={m.id} home={m.home} away={m.away} open={m.state === "pre"} /></>}
      {!guest && isSoccer && <><h2>Community gegen Modell</h2><VoteBox fixture={m.id} home={m.home} away={m.away} model={md ? (() => { const g = (k: string) => Math.round((md.picks.find((p) => p.pick === k)?.prob ?? 0) * 100); return { H: g("Heimsieg"), D: g("Unentschieden"), A: g("Auswärtssieg") }; })() : undefined} /></>}
      {!guest && md && md.kind !== "basketball" && <a className="more" href={`/api/karte?f=${encodeURIComponent(m.id)}`} target="_blank" rel="noopener">Teilen-Karte öffnen (Bild zum Speichern)</a>}
      {guest ? <GuestNote /> : <><Reactions fixture={m.id} /><h2>Kommentare</h2><Comments fixture={m.id} /></>}
      <h2>Aufstellung</h2>
      {!isSoccer || source !== "ESPN" ? <div className="note"><Badge t="NICHT VERFÜGBAR" /> Für diesen Wettbewerb ist die Aufstellung nicht angebunden.</div>
        : lu ? <>{(["home", "away"] as const).map((k) => lu![k] && <div key={k} className="card"><b>{k === "home" ? m.home : m.away}{lu![k]!.formation ? ` · ${lu![k]!.formation}` : ""}</b><div className="mu" style={{ marginTop: 6 }}>{lu![k]!.starters.map((p) => `${p.no ? p.no + " " : ""}${p.name}${p.pos ? ` (${p.pos})` : ""}`).join(", ")}</div></div>)}
          <div className="mu" style={{ fontSize: 12 }}>Quelle: ESPN, Datenformat noch nicht im Live-Betrieb geprüft · <Age iso={luAt} label="Abgerufen" maxMinutes={10} /></div></>
        : <div className="note"><Badge t="NICHT VERFÜGBAR" /> {luErr ? `Die Quelle hat die Aufstellung nicht geliefert (${luErr}).` : "Aufstellung noch nicht veröffentlicht oder von der Quelle nicht geliefert."} Quelle: ESPN{luAt && <> · <Age iso={luAt} label="Abgefragt" maxMinutes={10} /></>}</div>}
      <h2>Modellanalyse</h2>
      {m.state !== "pre" ? <div className="note">Die aktuelle Tabelle liefert keine rückwirkende Vorhersage. Gespeicherte Prognosen stehen, falls vorhanden, unter „Vorher gesagt“.</div> : md ? (<>
        <div className="note" style={{ marginBottom: 10 }}><Badge t={md.kind === "basketball" ? "GESCHÄTZT" : "BERECHNET"} /> {md.kind === "basketball" ? `Basketball-Modell aus Saison-Punkteschnitt (nicht validiert; Heimvorteil und Streuung sind feste Annahmen) · erwartete Punkte ${md.lh.toFixed(1)} : ${md.la.toFixed(1)} · Differenz ${(md.lh - md.la).toFixed(1)}` : `Poisson-Modell · erwartete Tore ${md.lh.toFixed(2)} : ${md.la.toFixed(2)}`} · Stichprobe {md.sample} Spiele · Datenqualität {md.quality}. Quelle: Tabelle von {source}. Keine Berücksichtigung von Verletzungen, Ausfällen, Aufstellung, Rest-Tagen oder Form.</div>
        {md.picks.map((p) => <PickCard key={p.id} p={p} m={m} />)}
      </>) : <div className="note"><Badge t="NICHT VERFÜGBAR" /> Für dieses Spiel liegen keine Tabellenwerte vor, deshalb gibt es keine Modellrechnung.</div>}
      <div className="note" style={{ marginTop: 12 }}>Quoten: nicht angebunden. Manuelle Quoteneingabe und Value-Berechnung folgen im Value Scanner.</div>
    </>
  );
}
