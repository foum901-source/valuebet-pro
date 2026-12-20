import Link from "@/components/Link";
import AnalyseView from "@/components/AnalyseView";
import { Box, KV, PeriodTable, Src, StatBars, Timeline, type TlItem } from "@/components/parts";
import type { Match } from "@/lib/data";
import { analyse } from "@/lib/analyse";
import { hadShootout, sourceOf, sportOfSlug, stateOf, teamResult } from "@/lib/ev";
import { matchHref } from "@/lib/matchLink";
export const timelineOf = (m: Match): TlItem[] => (m.events ?? []).filter((e) => !e.shootout).map((e) => ({ min: e.min, side: e.side === "home" ? "a" : e.side === "away" ? "b" : null, kind: e.kind, label: e.label, player: e.player }));
/** Rechte Seite auf breiten Bildschirmen: Verlauf, Abschnitte, Statistik und die Analyse des gewählten Spiels. Nur was die Quelle wirklich liefert; Lücken werden genannt. */
export default function MatchPane({ m, stand }: { m: Match; stand: string }) {
  const sport = sportOfSlug(m.slug), src = sourceOf(m.slug), st = stateOf(m), running = st === "live" || st === "pause" || st === "post", res = running && (sport === "fussball" || sport === "eishockey" || sport === "basketball") ? teamResult(sport, m.lines, hadShootout(m)) : null, tl = timelineOf(m);
  return (<>
    {running && sport === "fussball" && <Box title="Spielverlauf" id="verlauf">{tl.length ? <Timeline items={tl} /> : <div className="mu">Die Quelle meldet für dieses Spiel noch keine Tore oder Karten.</div>}<Src>Tore und Karten laut {src}.</Src></Box>}
    {res && (sport === "eishockey" || sport === "basketball" || sport === "fussball") && <Box title={sport === "basketball" ? "Viertel" : sport === "eishockey" ? "Drittel" : "Abschnitte"}><PeriodTable r={res} names={[m.home, m.away]} sport={sport} /></Box>}
    {running && !res && sport !== "fussball" && <Box title="Spielabschnitte"><div className="mu">Die Quelle liefert für dieses Spiel keine Ergebnisse je Abschnitt.</div></Box>}
    {m.stats && m.stats.length > 0 && <Box title="Statistik"><StatBars stats={m.stats.map((s) => ({ label: s.label, a: s.home, b: s.away, av: s.hv, bv: s.av }))} /><Src>Mannschaftswerte laut {src}.</Src></Box>}
    {st === "pre" ? <AnalyseView id={m.id} a={analyse(m, src)} stand={stand} compact />
      : running && <Box an title="Analyse gibt es nur vor dem Spiel">Nach dem Anpfiff rechnet die App nicht neu. Eine vor Beginn gespeicherte Vorhersage steht im Match Center unter Analyse.</Box>}
    {m.venue && <Box><KV k="Spielort" v={m.venue} /></Box>}
    <Link className="btn" href={matchHref(m)} prefetch={false} style={{ width: "100%" }}>Ganzes Match Center öffnen</Link>
  </>);
}
