import Link from "@/components/Link";
import { SIcon } from "@/components/SportIcon";
import { getDay, type Match } from "@/lib/data";
import { sportOfSlug } from "@/lib/ev";
import { matchHref } from "@/lib/matchLink";
import { LEAGUES } from "@/lib/leagues";
import { sportLabel, type SportKey } from "@/lib/sport";
import { timeIn, ymdIn } from "@/lib/tz";
const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10).replaceAll("-", "");
/** Die nächsten angesetzten Begegnungen in den gewählten Sportarten, aus den nächsten Tagen (höchstens `days` Tage, höchstens `max` Einträge).
 *  Nur angesetzte Spiele mit Uhrzeit von der Quelle, nichts geschätzt. Fremde Sportarten erscheinen hier nie. */
export async function nextInSports(sports: readonly SportKey[], fromMs: number, days = 4, max = 5): Promise<Match[]> {
  const parts = await Promise.all(Array.from({ length: days }, (_, i) => getDay(ymd(fromMs + i * 86400e3)).catch(() => ({ matches: [] as Match[] }))));
  const seen = new Set<string>();
  return parts.flatMap((p) => p.matches).filter((m) => m.state === "pre" && Date.parse(m.kickoff) > fromMs && sports.includes(sportOfSlug(m.slug)) && !seen.has(m.id) && !!seen.add(m.id))
    .sort((a, b) => a.kickoff.localeCompare(b.kickoff)).slice(0, max);
}
/** Kasten „Als Nächstes in deinen Sportarten“. Ohne Treffer sagt er das offen. */
export default async function Upcoming({ sports, tz, fromMs }: { sports: readonly SportKey[]; tz: string; fromMs: number }) {
  const list = await nextInSports(sports, fromMs), today = ymdIn(new Date(fromMs), tz);
  const when = (iso: string) => { const d = ymdIn(new Date(iso), tz); return `${d === today ? "Heute" : new Date(iso).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric", timeZone: tz })}, ${timeIn(iso, tz)} Uhr`; };
  return <div className="v-next" data-upcoming>
    <b>Als Nächstes in {sports.length === 1 ? sportLabel(sports[0]) : "deinen Sportarten"}</b>
    {list.length ? <ul>{list.map((m) => <li key={m.id}><Link href={matchHref(m)} prefetch={false}><SIcon n={sportOfSlug(m.slug)} /><span><b>{m.home} gegen {m.away}</b><small>{when(m.kickoff)} · {LEAGUES.find((l) => l.slug === m.slug)?.name ?? m.league}</small></span></Link></li>)}</ul>
      : <p className="mu">In den Daten der nächsten vier Tage steht noch keine angesetzte Begegnung.</p>}
  </div>;
}
