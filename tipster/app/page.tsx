import Link from "next/link";
import { LEAGUES, getDay, topPicks, topCombos } from "@/lib/data";
import { Top, PickCard, MatchRow, pct } from "@/components/Ui";
import PollCard from "@/components/PollCard";
import SpoilerToggle from "@/components/Spoiler";
import { FavStar, FavOnlyPill, FavSection, FavEmpty } from "@/components/Fav";
export const revalidate = 120;
const ymd = (d: Date) => d.toISOString().slice(0, 10).replaceAll("-", "");
const SPORTS = [["alle", "Alle"], ["fussball", "Fußball"], ["eishockey", "Eishockey"], ["basketball", "Basketball"]] as const;
const sportOf = (slug: string) => { const s = LEAGUES.find((l) => l.slug === slug)?.sport ?? "soccer"; return s.startsWith("hockey") ? "eishockey" : s.startsWith("basketball") ? "basketball" : "fussball"; };
export default async function Home({ searchParams }: { searchParams: Promise<{ d?: string; s?: string; live?: string }> }) {
  const sp = await searchParams, days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() + i * 86400e3));
  const sel = days.map(ymd).includes(sp.d ?? "") ? sp.d! : ymd(days[0]), sport = SPORTS.some(([k]) => k === sp.s) ? sp.s! : "alle", onlyLive = sp.live === "1";
  const t = await getDay(sel);
  const all = t.matches.filter((m) => sport === "alle" || sportOf(m.slug) === sport), liveN = all.filter((m) => m.state === "in").length;
  const shown = all.filter((m) => !onlyLive || m.state === "in");
  const picks = topPicks(t.matches.filter((m) => sportOf(m.slug) === "fussball"), 5), combos = topCombos(picks);
  const href = (o: { d?: string; s?: string; live?: string }) => { const q = new URLSearchParams({ d: sel, s: sport, ...(onlyLive ? { live: "1" } : {}), ...o } as Record<string, string>); if (q.get("live") === "0") q.delete("live"); return `/?${q}`; };
  const groups = new Map<string, typeof shown>();
  shown.forEach((m) => groups.set(m.slug, [...(groups.get(m.slug) ?? []), m]));
  const order = [...groups.keys()].sort((a, b) => LEAGUES.findIndex((l) => l.slug === a) - LEAGUES.findIndex((l) => l.slug === b));
  return (
    <>
      <Top updatedAt={t.updatedAt} />
      <PollCard />
      <div className="scroll days">{days.map((d, i) => { const k = ymd(d); return (
        <Link key={k} href={href({ d: k })} className={`day ${k === sel ? "on" : ""}`}><small>{i === 0 ? "Heute" : d.toLocaleDateString("de-DE", { weekday: "short", timeZone: "Europe/Berlin" })}</small><b>{d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", timeZone: "Europe/Berlin" })}</b></Link>); })}</div>
      <div className="scroll">{SPORTS.map(([k, l]) => <Link key={k} href={href({ s: k })} className={`pill ${k === sport ? "on" : ""}`}>{l}</Link>)}
        <Link href={href({ live: onlyLive ? "0" : "1" })} className={`pill ${onlyLive ? "on" : ""}`}>● Live ({liveN})</Link><FavOnlyPill /><SpoilerToggle /></div>
      <div className="mu" style={{ margin: "2px 0 8px" }}>{shown.length} Spiele in {order.length} Wettbewerben (Filter "Favoriten" blendet Ligen aus)</div>
      {t.errors.length > 0 && <div className="note" style={{ marginBottom: 12 }}><b>NICHT VERFÜGBAR:</b> {t.errors.slice(0, 4).join(" · ")}{t.errors.length > 4 ? ` · +${t.errors.length - 4} weitere` : ""}</div>}
      {order.map((slug) => { const lg = LEAGUES.find((l) => l.slug === slug)!; return (
        <FavSection key={slug} slug={slug}><section className="lgbox">
          <div className="lghead"><Link href={`/ligen/${slug}`} style={{ flex: 1 }}><small>{lg.country}</small> <b>{lg.name}</b></Link><span className="mu"><FavStar slug={slug} /><Link href={`/ligen/${slug}`}>{groups.get(slug)!.length} ›</Link></span></div>
          {groups.get(slug)!.map((m) => <MatchRow key={m.id} m={m} showLeague={false} />)}
        </section></FavSection>); })}
      <FavEmpty slugs={order} />
      {!shown.length && <div className="note">Keine Spiele in dieser Ansicht.</div>}
      {picks.length > 0 && <><h2>Modell-Favoriten am Tag</h2>{picks.map((p) => <PickCard key={p.id} p={p} m={p.m} />)}</>}
      {combos.length > 0 && <h2>Kombis aus Modell-Favoriten</h2>}
      {combos.map((c, i) => (
        <div className="card legs" key={i}>
          <div className="row"><b>Kombi {i + 1}</b><span className="odds" title="Produkt der fairen Modellquoten">{c.odds.toFixed(2)}</span></div>
          {c.legs.map((l) => <div key={l.id} className="row"><span>{l.pick} <span className="mu">· {l.m.home} – {l.m.away}</span></span><span className="mu">{pct(l.prob)}</span></div>)}
          <div className="mu" style={{ marginTop: 6 }}>Gesamtwahrscheinlichkeit {pct(c.p)} (Annahme: unabhängige Ereignisse). Faire Modellquote, keine Buchmacherquote.</div>
        </div>
      ))}
      <div className="note" style={{ marginTop: 16 }}>18+ | Keine Wettberatung. Wetten bergen Verlustrisiko. Hilfe: BZgA 0800 1 37 27 00. <Link href="/news" style={{ color: "var(--gold)", fontWeight: 600 }}>Datenquellen</Link></div>
    </>
  );
}
