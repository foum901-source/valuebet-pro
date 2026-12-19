import Link from "next/link";
import { notFound } from "next/navigation";
import { LEAGUES, getLeague } from "@/lib/data";
import { Top, MatchRow } from "@/components/Ui";
import { cookies } from "next/headers";
import { TZ_COOKIE, validTz } from "@/lib/tz";
import { LiveStamp } from "@/components/LiveScore";
const dayLabel = (iso: string, tz: string) => new Date(iso).toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "long", timeZone: tz });
const dayKey = (iso: string, tz: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: tz });
const RANGES = [7, 14, 30];
export default async function Liga({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tage?: string }> }) {
  const tz = validTz((await cookies()).get(TZ_COOKIE)?.value), { slug } = await params, { tage } = await searchParams, l = LEAGUES.find((x) => x.slug === slug);
  if (!l) notFound();
  const days = RANGES.includes(Number(tage)) ? Number(tage) : 14;
  const t = await getLeague(slug, days);
  const groups = new Map<string, typeof t.matches>();
  t.matches.forEach((m) => groups.set(dayKey(m.kickoff, tz), [...(groups.get(dayKey(m.kickoff, tz)) ?? []), m]));
  return (<>
    <Top updatedAt={t.updatedAt} />
    <LiveStamp />
    <h2 style={{ marginTop: 0 }}>{l.country} · {l.name}</h2>
    {l.source && <div className="mu" style={{ margin: "-6px 0 8px", fontSize: 12 }}>Datenquelle: {l.source} (freie Community-Quelle, Live-Stand nur grob)</div>}
    <div className="seg">{RANGES.map((r) => <Link key={r} href={`/ligen/${slug}?tage=${r}`} className={r === days ? "on" : ""}>{r} Tage</Link>)}</div>
    <div className="mu" style={{ margin: "6px 0 10px" }}>{t.matches.length} Spiele in den nächsten {days} Tagen</div>
    {t.error && <div className="note">NICHT VERFÜGBAR: {t.error}</div>}
    {[...groups.entries()].map(([k, ms]) => (<div key={k}><h3 className="lg">{dayLabel(ms[0].kickoff, tz)}</h3>{ms.map((m) => <MatchRow key={m.id} m={m} showLeague={false} />)}</div>))}
    {!t.matches.length && !t.error && <div className="note">Keine Spiele im Zeitraum (Pause oder Spielplan noch nicht veröffentlicht).</div>}
  </>);
}
