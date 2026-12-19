import Link from "next/link";
import { notFound } from "next/navigation";
import { LEAGUES, getLeague } from "@/lib/data";
import { Top, MatchRow } from "@/components/Ui";
import { LiveStamp } from "@/components/LiveScore";
export const revalidate = 300;
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "long", timeZone: "Europe/Berlin" });
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
const RANGES = [7, 14, 30];
export default async function Liga({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tage?: string }> }) {
  const { slug } = await params, { tage } = await searchParams, l = LEAGUES.find((x) => x.slug === slug);
  if (!l) notFound();
  const days = RANGES.includes(Number(tage)) ? Number(tage) : 14;
  const t = await getLeague(slug, days);
  const groups = new Map<string, typeof t.matches>();
  t.matches.forEach((m) => groups.set(dayKey(m.kickoff), [...(groups.get(dayKey(m.kickoff)) ?? []), m]));
  return (<>
    <Top updatedAt={t.updatedAt} />
    <LiveStamp />
    <h2 style={{ marginTop: 0 }}>{l.country} · {l.name}</h2>
    <div className="seg">{RANGES.map((r) => <Link key={r} href={`/ligen/${slug}?tage=${r}`} className={r === days ? "on" : ""}>{r} Tage</Link>)}</div>
    <div className="mu" style={{ margin: "6px 0 10px" }}>{t.matches.length} Spiele in den nächsten {days} Tagen</div>
    {t.error && <div className="note">NICHT VERFÜGBAR: {t.error}</div>}
    {[...groups.entries()].map(([k, ms]) => (<div key={k}><h3 className="lg">{dayLabel(ms[0].kickoff)}</h3>{ms.map((m) => <MatchRow key={m.id} m={m} showLeague={false} />)}</div>))}
    {!t.matches.length && !t.error && <div className="note">Keine Spiele im Zeitraum (Pause oder Spielplan noch nicht veröffentlicht).</div>}
  </>);
}
