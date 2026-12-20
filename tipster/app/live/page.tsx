import Link from "next/link";
import { getDay, type Match } from "@/lib/data";
import { LEAGUES, scoreboardDayLive } from "@/lib/providers/espn";
import { resolveLive } from "@/lib/live";
import { liveCandidates, applyFresh } from "@/lib/liveList";
import { Top, MatchRow } from "@/components/Ui";
import { LiveStamp } from "@/components/LiveScore";
import Age from "@/components/Age";
import { flagOf } from "@/lib/flags";
export const dynamic = "force-dynamic";
const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10).replaceAll("-", "");
const SPORTS = [["alle", "Alle"], ["fussball", "Fußball"], ["eishockey", "Eishockey"], ["basketball", "Basketball"]] as const;
const sportOf = (slug: string) => { const s = LEAGUES.find((l) => l.slug === slug)?.sport ?? "soccer"; return s.startsWith("hockey") ? "eishockey" : s.startsWith("basketball") ? "basketball" : "fussball"; };
/** Live: unabhängig vom gewählten Tag. Laufende Spiele werden frisch nachgeladen (nicht aus dem 10-Minuten-Speicher), sonst fehlten gerade angepfiffene Spiele. */
export default async function Live({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const sp = await searchParams, sport = SPORTS.some(([k]) => k === sp.s) ? sp.s! : "alle", now = Date.now();
  const days = await Promise.all([ymd(now - 86400e3), ymd(now)].map((d) => getDay(d)));
  const seen = new Set<string>(), all: Match[] = days.flatMap((d) => d.matches).filter((m) => !seen.has(m.id) && !!seen.add(m.id));
  const cand = liveCandidates(all, now);
  const fresh = await resolveLive(cand.map((m) => ({ id: m.id, kickoff: m.kickoff })), new Set(LEAGUES.map((l) => l.slug)), (s, d) => scoreboardDayLive(s, d));
  const merged = applyFresh(all, fresh.items), pick = (m: Match) => sport === "alle" || sportOf(m.slug) === sport;
  const live = merged.filter((m) => m.state === "in" && pick(m)), next = merged.filter((m) => m.state === "pre" && Date.parse(m.kickoff) > now - 4 * 3600e3 && pick(m)).sort((a, b) => a.kickoff.localeCompare(b.kickoff)).slice(0, 6);
  const groups = new Map<string, Match[]>(); live.forEach((m) => groups.set(m.slug, [...(groups.get(m.slug) ?? []), m]));
  const stamp = fresh.items.map((i) => i.fetchedAt).filter(Boolean).sort().at(-1);
  const errs = [...new Set(days.flatMap((d) => d.errors))];
  const down = cand.length > 0 && fresh.failed.length === cand.length;
  return (<>
    <Top />
    <LiveStamp />
    <div className="hero"><small>Live</small><h1>{live.length === 1 ? "1 Spiel läuft" : `${live.length} Spiele laufen`}</h1>{stamp ? <p><Age iso={stamp} label="Stand" maxMinutes={5} /></p> : <p>Der Stand wird alle paar Sekunden aktualisiert, solange du hier bist.</p>}</div>
    <div className="scroll">{SPORTS.map(([k, l]) => <Link key={k} href={k === "alle" ? "/live" : `/live?s=${k}`} className={`pill ${k === sport ? "on" : ""}`}>{l}</Link>)}</div>
    {down && <div className="note" style={{ marginBottom: 12 }}><b>NICHT VERFÜGBAR:</b> Die Live-Quelle antwortet gerade nicht. Angezeigt wird der letzte Zwischenspeicher, der bis zu 10 Minuten alt sein kann.</div>}
    {errs.length > 0 && <div className="note" style={{ marginBottom: 12 }}>{errs.slice(0, 3).join(" · ")}{errs.length > 3 ? ` · +${errs.length - 3} weitere` : ""}</div>}
    {[...groups.entries()].map(([slug, ms]) => { const lg = LEAGUES.find((l) => l.slug === slug)!; return (<section key={slug} className="lgbox"><div className="lghead"><Link href={`/ligen/${slug}`} style={{ flex: 1 }}><span className="flag">{flagOf(lg.country)}</span> <b>{lg.name}</b> <small>{lg.country}</small></Link></div>{ms.map((m) => <MatchRow key={m.id} m={m} showLeague={false} />)}</section>); })}
    {!live.length && <div className="note">Gerade läuft kein Spiel{sport !== "alle" ? " in dieser Sportart" : ""}.</div>}
    {!live.length && next.length > 0 && <><h2>Als Nächstes</h2>{next.map((m) => <MatchRow key={m.id} m={m} />)}</>}
  </>);
}
