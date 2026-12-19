import { ueberblick, ueberblickOffen } from "@/lib/ueberblick";
import Link from "next/link";
import { LEAGUES, getDay, topPicks, topCombos } from "@/lib/data";
import { Top, PickCard, MatchRow, pct } from "@/components/Ui";
import { LiveStamp } from "@/components/LiveScore";
import PollCard from "@/components/PollCard";
import SpoilerToggle from "@/components/Spoiler";
import { FavStar, FavOnlyPill, FavSection, FavEmpty } from "@/components/Fav";
import { RecentBar } from "@/components/Saved";
import ThemeToggle from "@/components/Theme";
import { berlinYmd, matchesQuery, quickDays, isQuick, groupByTime } from "@/lib/home";
export const revalidate = 120;
const ymd = berlinYmd;
const SPORTS = [["alle", "Alle"], ["fussball", "Fußball"], ["eishockey", "Eishockey"], ["basketball", "Basketball"]] as const;
const sportOf = (slug: string) => { const s = LEAGUES.find((l) => l.slug === slug)?.sport ?? "soccer"; return s.startsWith("hockey") ? "eishockey" : s.startsWith("basketball") ? "basketball" : "fussball"; };
export default async function Home({ searchParams }: { searchParams: Promise<{ d?: string; s?: string; live?: string; q?: string; k?: string; g?: string }> }) {
  const sp = await searchParams, days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() + i * 86400e3));
  const sel = days.map(ymd).includes(sp.d ?? "") ? sp.d! : ymd(days[0]), sport = SPORTS.some(([k]) => k === sp.s) ? sp.s! : "alle", onlyLive = sp.live === "1";
  const quick = isQuick(sp.k) ? sp.k : undefined, q = (sp.q ?? "").slice(0, 60), byTime = sp.g === "zeit";
  const parts = await Promise.all((quick ? quickDays(quick) : [sel]).map((k) => getDay(k)));
  const seen = new Set<string>(), t = { matches: parts.flatMap((p) => p.matches).filter((m) => !seen.has(m.id) && !!seen.add(m.id)), errors: [...new Set(parts.flatMap((p) => p.errors))], updatedAt: parts.map((p) => p.updatedAt).sort()[0] ?? new Date().toISOString() };
  const all = t.matches.filter((m) => (sport === "alle" || sportOf(m.slug) === sport) && matchesQuery(m, q)), liveN = all.filter((m) => m.state === "in").length;
  const shown = all.filter((m) => !onlyLive || m.state === "in");
  const picks = topPicks(t.matches.filter((m) => sportOf(m.slug) === "fussball"), 5), combos = topCombos(picks);
  const href = (o: { d?: string; s?: string; live?: string; k?: string; g?: string }) => { const base: Record<string, string> = { d: sel, s: sport, ...(onlyLive ? { live: "1" } : {}), ...(q ? { q } : {}), ...(quick ? { k: quick } : {}), ...(byTime ? { g: "zeit" } : {}), ...o }; if (o.d) delete base.k; for (const k of ["live", "k", "g"]) if (!base[k] || base[k] === "0") delete base[k]; return `/?${new URLSearchParams(base)}`; };
  const groups = new Map<string, typeof shown>();
  shown.forEach((m) => groups.set(m.slug, [...(groups.get(m.slug) ?? []), m]));
  const order = [...groups.keys()].sort((a, b) => LEAGUES.findIndex((l) => l.slug === a) - LEAGUES.findIndex((l) => l.slug === b));
  return (
    <>
      <Top updatedAt={t.updatedAt} />
      <LiveStamp />
      <PollCard />
      <form className="search" action="/" role="search">
        <input type="search" name="q" defaultValue={q} placeholder="Team oder Liga suchen" aria-label="Team oder Liga suchen" maxLength={60} />
        <input type="hidden" name="d" value={sel} /><input type="hidden" name="s" value={sport} />{quick && <input type="hidden" name="k" value={quick} />}{byTime && <input type="hidden" name="g" value="zeit" />}{onlyLive && <input type="hidden" name="live" value="1" />}
        <button type="submit">Suchen</button>
      </form>
      <RecentBar />
      {sel === ymd(days[0]) && !q && !quick && ueberblickOffen() && (() => { const u = ueberblick(t.matches.filter((m) => sportOf(m.slug) === "fussball")); return u.spiele > 0 ? (
        <div className="card"><div className="row"><b>Tagesüberblick</b><span className="mu">{u.spiele} Spiele · {u.ligen} Wettbewerbe</span></div>
          {u.klarste.length > 0 ? u.klarste.map((x) => <div key={x.id} className="row" style={{ marginTop: 6 }}><a href={`/spiel/${x.id}`}>{x.home} – {x.away}</a><span className="mu">{x.pick} {Math.round(x.prob * 100)} %</span></div>) : <div className="mu" style={{ marginTop: 6 }}>Für heute gibt es noch keine Modellrechnung mit ausreichender Datenqualität.</div>}
          <div className="mu" style={{ marginTop: 8 }}>Wahrscheinlichkeiten laut Modell, keine Sicherheit und keine Wettempfehlung.</div></div>) : null; })()}
      <div className="scroll">{([["heute", "Heute"], ["morgen", "Morgen"], ["wochenende", "Wochenende"]] as const).map(([k, l]) => <Link key={k} href={href({ k: quick === k ? "0" : k })} className={`pill ${quick === k ? "on" : ""}`}>{l}</Link>)}
        <Link href={href({ g: byTime ? "0" : "zeit" })} className={`pill ${byTime ? "on" : ""}`}>Nach Uhrzeit</Link><ThemeToggle /></div>
      <div className="scroll days">{days.map((d, i) => { const k = ymd(d); return (
        <Link key={k} href={href({ d: k })} className={`day ${!quick && k === sel ? "on" : ""}`}><small>{i === 0 ? "Heute" : d.toLocaleDateString("de-DE", { weekday: "short", timeZone: "Europe/Berlin" })}</small><b>{d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", timeZone: "Europe/Berlin" })}</b></Link>); })}</div>
      <div className="scroll">{SPORTS.map(([k, l]) => <Link key={k} href={href({ s: k })} className={`pill ${k === sport ? "on" : ""}`}>{l}</Link>)}
        <Link href={href({ live: onlyLive ? "0" : "1" })} className={`pill ${onlyLive ? "on" : ""}`}>● Live ({liveN})</Link><FavOnlyPill /><SpoilerToggle /></div>
      <div className="mu" style={{ margin: "2px 0 8px" }}>{shown.length} Spiele in {order.length} Wettbewerben (Filter "Favoriten" blendet Ligen aus)</div>
      {t.errors.length > 0 && <div className="note" style={{ marginBottom: 12 }}><b>NICHT VERFÜGBAR:</b> {t.errors.slice(0, 4).join(" · ")}{t.errors.length > 4 ? ` · +${t.errors.length - 4} weitere` : ""}</div>}
      {byTime && groupByTime(shown).map((g) => (
        <section key={g.label} className="lgbox"><div className="tgroup">{g.label}{g.label === "Zeit unbekannt" ? "" : " Uhr"}</div>
          {g.matches.map((m) => <FavSection key={m.id} slug={m.slug}><MatchRow m={m} /></FavSection>)}</section>))}
      {!byTime && order.map((slug) => { const lg = LEAGUES.find((l) => l.slug === slug)!; return (
        <FavSection key={slug} slug={slug}><section className="lgbox">
          <div className="lghead"><Link href={`/ligen/${slug}`} style={{ flex: 1 }}><small>{lg.country}</small> <b>{lg.name}</b></Link><span className="mu"><FavStar slug={slug} /><Link href={`/ligen/${slug}`}>{groups.get(slug)!.length} ›</Link></span></div>
          {groups.get(slug)!.map((m) => <MatchRow key={m.id} m={m} showLeague={false} />)}
        </section></FavSection>); })}
      {!byTime && <FavEmpty slugs={order} />}
      {!shown.length && <div className="note">{q ? `Keine Treffer für „${q}". Suche nach dem Namen eines Teams oder eines Wettbewerbs, zum Beispiel „Bayern" oder „Premier".` : onlyLive ? "Gerade läuft kein Spiel. Der Live-Filter zeigt nur laufende Spiele." : t.errors.length ? "Für diese Ansicht konnten keine Spiele geladen werden. Die Quellen stehen oben. Zieh nach unten, um es erneut zu versuchen." : "Keine Spiele in dieser Ansicht. Wähle einen anderen Tag oder eine andere Sportart."}</div>}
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
