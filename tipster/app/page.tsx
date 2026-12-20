import { Suspense } from "react";
import NewsStrip from "@/components/NewsStrip";
import { isGuest } from "@/lib/guest";
import { matchHref } from "@/lib/matchLink";
import { LocalTime } from "@/components/LocalTime";
import { ueberblick, ueberblickOffen } from "@/lib/ueberblick";
import Link from "next/link";
import { cookies } from "next/headers";
import { LEAGUES, getLocalDay, topPicks, topCombos } from "@/lib/data";
import { Top, PickCard, MatchRow, pct } from "@/components/Ui";
import { LiveStamp } from "@/components/LiveScore";
import PollCard from "@/components/PollCard";
import SpoilerToggle from "@/components/Spoiler";
import { FavStar, FavOnlyPill, FavSection, FavEmpty } from "@/components/Fav";
import { RecentBar } from "@/components/Saved";
import ThemeToggle from "@/components/Theme";
import { matchesQuery, groupByTime } from "@/lib/home";
import { klarheit, isTopspiel, maxProb } from "@/lib/klarheit";
import { MyTeams } from "@/components/Teams";
import { TZ_COOKIE, validTz, ymdIn } from "@/lib/tz";
const SPORTS = [["alle", "Alle"], ["fussball", "Fußball"], ["eishockey", "Eishockey"], ["basketball", "Basketball"]] as const;
const sportOf = (slug: string) => { const s = LEAGUES.find((l) => l.slug === slug)?.sport ?? "soccer"; return s.startsWith("hockey") ? "eishockey" : s.startsWith("basketball") ? "basketball" : "fussball"; };
export default async function Home({ searchParams }: { searchParams: Promise<{ d?: string; s?: string; live?: string; q?: string; g?: string }> }) {
  const guest = await isGuest();
  const sp = await searchParams, tz = validTz((await cookies()).get(TZ_COOKIE)?.value), ymd = (d: Date) => ymdIn(d, tz), days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() + i * 86400e3));
  const sel = days.map(ymd).includes(sp.d ?? "") ? sp.d! : ymd(days[0]), sport = SPORTS.some(([k]) => k === sp.s) ? sp.s! : "alle", onlyLive = sp.live === "1";
  const q = (sp.q ?? "").slice(0, 60), mode = (["liga", "klar", "unsicher"] as const).find((x) => x === sp.g) ?? "zeit", byLeague = mode === "liga";
  const t = await getLocalDay(sel, tz);
  const all = t.matches.filter((m) => (sport === "alle" || sportOf(m.slug) === sport) && matchesQuery(m, q)), liveN = all.filter((m) => m.state === "in").length;
  const base = all.filter((m) => !onlyLive || m.state === "in");
  const ranked = (k: "klar" | "unsicher") => base.filter((m) => m.state === "pre" && klarheit(m.model) === k).sort((a, b) => k === "klar" ? (maxProb(b.model) ?? 0) - (maxProb(a.model) ?? 0) : (maxProb(a.model) ?? 1) - (maxProb(b.model) ?? 1));
  const shown = mode === "klar" || mode === "unsicher" ? ranked(mode) : base;
  const tops = mode === "zeit" ? shown.filter((m) => m.state === "pre" && isTopspiel(m)).slice(0, 6) : [];
  const topIds = new Set(tops.map((m) => m.id)), rest = shown.filter((m) => !topIds.has(m.id));
  const picks = topPicks(t.matches.filter((m) => sportOf(m.slug) === "fussball"), 5), combos = topCombos(picks);
  const href = (o: { d?: string; s?: string; live?: string; g?: string }) => { const base: Record<string, string> = { d: sel, s: sport, ...(onlyLive ? { live: "1" } : {}), ...(q ? { q } : {}), ...(mode !== "zeit" ? { g: mode } : {}), ...o }; for (const k of ["live", "g"]) if (!base[k] || base[k] === "0") delete base[k]; return `/?${new URLSearchParams(base)}`; };
  const groups = new Map<string, typeof shown>();
  shown.forEach((m) => groups.set(m.slug, [...(groups.get(m.slug) ?? []), m]));
  const order = [...groups.keys()].sort((a, b) => LEAGUES.findIndex((l) => l.slug === a) - LEAGUES.findIndex((l) => l.slug === b));
  return (
    <>
      <Top updatedAt={t.updatedAt} />
      <LiveStamp />
      {!guest && <PollCard />}
      <Suspense fallback={null}><NewsStrip /></Suspense>
      <form className="search" action="/" role="search">
        <input type="search" name="q" defaultValue={q} placeholder="Team oder Liga suchen" aria-label="Team oder Liga suchen" maxLength={60} />
        <input type="hidden" name="d" value={sel} /><input type="hidden" name="s" value={sport} />{mode !== "zeit" && <input type="hidden" name="g" value={mode} />}{onlyLive && <input type="hidden" name="live" value="1" />}
        <button type="submit">Suchen</button><ThemeToggle />
      </form>
      <RecentBar />
      {sel === ymd(days[0]) && !q && ueberblickOffen() && (() => { const u = ueberblick(t.matches.filter((m) => sportOf(m.slug) === "fussball")); return u.spiele > 0 ? (
        <div className="card"><div className="row"><b>Tagesüberblick</b><span className="mu">{u.spiele} Spiele · {u.ligen} Wettbewerbe</span></div>
          {u.klarste.length > 0 ? u.klarste.map((x) => <div key={x.id} className="row" style={{ marginTop: 6 }}><a href={matchHref(t.matches.find((m) => m.id === x.id)!)}>{x.home} – {x.away}</a><span className="mu">{x.pick} {Math.round(x.prob * 100)} %</span></div>) : <div className="mu" style={{ marginTop: 6 }}>Für heute gibt es noch keine Modellrechnung mit ausreichender Datenqualität.</div>}
          <div className="mu" style={{ marginTop: 8 }}>Wahrscheinlichkeiten laut Modell, keine Sicherheit und keine Wettempfehlung.</div></div>) : null; })()}
      <div className="scroll days">{days.map((d, i) => { const k = ymd(d); return (
        <Link key={k} href={href({ d: k })} className={`day ${k === sel ? "on" : ""}`}><small>{i === 0 ? "Heute" : d.toLocaleDateString("de-DE", { weekday: "short", timeZone: tz })}</small><b>{d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", timeZone: tz })}</b></Link>); })}</div>
      <div className="scroll">{SPORTS.map(([k, l]) => <Link key={k} href={href({ s: k })} className={`pill ${k === sport ? "on" : ""}`}>{l}</Link>)}
        <Link href="/live" className="pill">● Live</Link><Link href={href({ g: "zeit" })} className={`pill ${mode === "zeit" ? "on" : ""}`}>Nach Uhrzeit</Link><Link href={href({ g: "liga" })} className={`pill ${byLeague ? "on" : ""}`}>Nach Liga</Link><Link href={href({ g: mode === "klar" ? "zeit" : "klar" })} className={`pill ${mode === "klar" ? "on" : ""}`}>Klarstes Bild</Link><Link href={href({ g: mode === "unsicher" ? "zeit" : "unsicher" })} className={`pill ${mode === "unsicher" ? "on" : ""}`}>Unsichere Spiele</Link><FavOnlyPill /><SpoilerToggle /></div>
      <div className="mu" style={{ margin: "2px 0 8px" }}>{shown.length} Spiele in {order.length} Wettbewerben (Filter "Favoriten" blendet Ligen aus)</div>
      {t.errors.length > 0 && <div className="note" style={{ marginBottom: 12 }}><b>NICHT VERFÜGBAR:</b> {t.errors.slice(0, 4).join(" · ")}{t.errors.length > 4 ? ` · +${t.errors.length - 4} weitere` : ""}</div>}
      <MyTeams items={shown.map((m) => ({ id: m.id, home: m.home, away: m.away, node: <Link href={matchHref(m)} prefetch={false} className="card row"><b>{m.home} – {m.away}</b><span className="mu">{m.state === "pre" ? <LocalTime iso={m.kickoff} /> : m.state === "in" ? "Live ›" : "Ergebnis ›"}</span></Link> }))} />
      {tops.length > 0 && <section className="lgbox"><div className="tgroup">Topspiele</div>{tops.map((m) => <MatchRow key={m.id} m={m} />)}</section>}
      {(mode === "klar" || mode === "unsicher") && <div className="mu" style={{ margin: "0 0 8px" }}>{mode === "klar" ? "Sortiert nach höchster Modellwahrscheinlichkeit. Das ist eine Einordnung des Modells, keine Wettempfehlung." : "Spiele, bei denen das Modell wenig Halt hat (dünne Datenlage oder ausgeglichen). Verletzungen und Aufstellungen fließen nicht ein."}</div>}
      {(mode === "klar" || mode === "unsicher") && shown.map((m) => <MatchRow key={m.id} m={m} />)}
      {mode === "zeit" && groupByTime(rest, tz).map((g) => (
        <section key={g.label} className="lgbox"><div className="tgroup">{g.label}{g.label === "Zeit unbekannt" ? "" : " Uhr"}</div>
          {g.matches.map((m) => <FavSection key={m.id} slug={m.slug}><MatchRow m={m} /></FavSection>)}</section>))}
      {byLeague && order.map((slug) => { const lg = LEAGUES.find((l) => l.slug === slug)!; return (
        <FavSection key={slug} slug={slug}><section className="lgbox">
          <div className="lghead"><Link href={`/ligen/${slug}`} style={{ flex: 1 }}><small>{lg.country}</small> <b>{lg.name}</b></Link><span className="mu"><FavStar slug={slug} /><Link href={`/ligen/${slug}`}>{groups.get(slug)!.length} ›</Link></span></div>
          {groups.get(slug)!.map((m) => <MatchRow key={m.id} m={m} showLeague={false} />)}
        </section></FavSection>); })}
      {byLeague && <FavEmpty slugs={order} />}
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
