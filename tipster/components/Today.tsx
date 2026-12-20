"use client";
import Link from "@/components/Link";
import { NudgeWhile } from "@/components/Pending";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type MouseEvent, type ReactNode } from "react";
import { EventRow } from "@/components/EventRow";
import { MatchHead } from "@/components/MatchHead";
import { SIcon } from "@/components/SportIcon";
import { useLiveMap } from "@/components/LiveScore";
import { useActions, useFavLeagues, useFavTeams } from "@/components/useTrack";
import { EditSportsChip } from "@/components/SportPicker";
import { useNow, useViewer, useWide } from "@/components/Viewer";
import { applyLive, sourceOf, type LoadError } from "@/lib/ev";
import { LIVE_ID, MAX_LIVE_ITEMS as LIVE_BATCH, shouldPoll } from "@/lib/live";
import { allOn, inScope as scopeOf, mineLabel, visibleSports } from "@/lib/prefs";
import { applyFilter, blocksByComp, blocksByTime, counts, isFav, isLive, nextConfirmed, pickSelection, sportLabel, type Ev, type SortMode, type SportKey, type View, listInit, type ListInit } from "@/lib/sport";
import { followedIds } from "@/lib/track";
import { timeIn } from "@/lib/tz";
export type DayChip = { key: string; top: string; num: string };
export type TodayInit = ListInit;
type Props = { events: Ev[]; tz: string; nowIso: string; base: string; day: string; days: DayChip[]; title: string; dateLabel: string; init: TodayInit; coverage: SportKey[]; errors: LoadError[]; liveDown?: boolean; demo?: boolean; lockLive?: boolean;
  paneFor: string | null; pane: ReactNode; footer?: ReactNode; variant?: ReactNode };
const MAX_MULTI = 4;
// Geplante Abdeckung je Sportart ohne Datenquelle. Das ist ein Ziel und keine Zusage: Verträge und Rechte sind nicht geklärt, in der App stehen deshalb keine echten Events dieser Veranstalter.
const ZIEL: Partial<Record<SportKey, string>> = { mma: "Ziel sind OKTAGON MMA, German MMA Championship (GMC), UFC und PFL.", boxen: "Ziel sind große Boxabende mit Haupt- und Vorkämpfen.", tennis: "Ziel sind die großen Turniere der Damen und Herren.", esport: "Ziel sind große Turniere mit Serien und Ranglisten." };
/** Der Sporttag: Kopf, Tage, Sportarten, Filter und direkt darunter die Liste. Filter und Sortierung wirken sofort im Browser (keine Wartezeit auf den Server). Auf breiten Bildschirmen steht rechts das geöffnete Event. */
export default function Today({ events, tz, nowIso, base, day, days, title, dateLabel, init, coverage, errors: allErrors, liveDown, demo, lockLive, paneFor, pane, footer, variant }: Props) {
  const router = useRouter(), wide = useWide(), now = useNow(Date.parse(nowIso)), [pending, startNav] = useTransition();
  // "Zurück" im Verlauf holt die Seite aus dem Zwischenspeicher, mit den Startwerten des ersten Aufrufs. Maßgeblich ist deshalb die Adresse, in der die Filter mitgeführt werden.
  const spx = useSearchParams(), [i0] = useState<ListInit>(() => { try { return listInit((k) => spx.get(k), new Set(events.map((e) => e.id)), lockLive); } catch { return init; } });
  // Persönliche Sportauswahl: Standard sind nur die eigenen Sportarten. "Alle" zeigt den Rest, ohne die Auswahl zu ändern. Eigene gemerkte Events bleiben immer sichtbar.
  // Ein Direktlink auf ein Event (e) oder eine Sportart (s) außerhalb der Auswahl schaltet auf "Alle", damit links in der Liste steht, was rechts geöffnet ist.
  const { mine } = useViewer(), [all, setAll] = useState(() => { const open = spx.get("e") ?? paneFor, ev = open ? events.find((e) => e.id === open) : undefined; return allOn(mine, i0.all, i0.sport) || (!!mine && !!ev && !mine.includes(ev.sport)); });
  const wideScope = !mine || all, vis = useMemo(() => visibleSports(mine, all), [mine, all]);
  const [sport, setSport] = useState<SportKey | "alle">(i0.sport), [view, setView] = useState<View>(lockLive ? "live" : i0.view), [sort, setSort] = useState<SortMode>(i0.sort), [q, setQ] = useState(i0.q), [searching, setSearching] = useState(!!i0.q);
  const [sel, setSel] = useState<string | null>(() => spx.get("e") ?? paneFor), [multi, setMulti] = useState<string[]>(i0.multi), [multiOn, setMultiOn] = useState(i0.multi.length > 0), [swap, setSwap] = useState<string | null>(null), [goDay, setGoDay] = useState<string | null>(null);
  const { track, onBell, onStar } = useActions(), teams = useFavTeams(), favLeagues = useFavLeagues();
  const followed = useMemo(() => followedIds(track ?? {}), [track]), teamSet = useMemo(() => new Set(teams), [teams]), favs = useMemo(() => ({ followed, teams: teamSet }), [followed, teamSet]);
  const inScope = useCallback((e: Ev) => wideScope || mine!.includes(e.sport), [wideScope, mine]);
  // Live-Stände: nur echte Events im Zeitfenster, eine gemeinsame Anfrage alle 15 s, pausiert bei verdecktem Tab. Abgefragt wird nur, was sichtbar sein kann: die gewählten Sportarten und alles Gemerkte.
  const pollKey = events.filter((e) => !e.demo && e.kickoff && LIVE_ID.test(e.id) && (inScope(e) || isFav(e, favs)) && shouldPoll(e.state === "pre" ? "pre" : isLive(e) ? "in" : "post", e.kickoff, now)).map((e) => `${e.id}|${e.kickoff}`).join(",");
  const live = useLiveMap(useMemo(() => (pollKey ? pollKey.split(",").map((p) => { const [id, kickoff] = p.split("|"); return { id, kickoff }; }) : []), [pollKey]));
  const evs = useMemo(() => events.map((e) => { const s = live.get(e.id); return s ? applyLive(e, s) : e; }), [events, live]), polled = pollKey ? pollKey.split(",").length : 0;
  const effRef = useRef<string | null>(null), lastRefresh = useRef(0);
  // Im Umfang "Meine" stehen die eigenen Sportarten und alles, was die Person selbst gemerkt hat (auch aus anderen Sportarten).
  const scoped = useMemo(() => scopeOf(evs, mine, all, (e) => isFav(e, favs)), [evs, mine, all, favs]);
  const bySport = useMemo(() => applyFilter(scoped, { sport, view: "alle", q, ...favs }), [scoped, sport, q, favs]);
  // Favoriten gelten über alle Sportarten: Was die Person selbst gemerkt hat, verschwindet nie wegen der Sportauswahl.
  const favList = useMemo(() => applyFilter(evs, { sport, view: "fav", q, ...favs }), [evs, sport, q, favs]);
  const shown = useMemo(() => (view === "fav" ? favList : applyFilter(scoped, { sport, view, q, ...favs })), [view, favList, scoped, sport, q, favs]);
  const blocks = useMemo(() => (sort === "zeit" ? blocksByTime(shown) : blocksByComp(shown, new Set(favLeagues))), [shown, sort, favLeagues]);
  const cnt = useMemo(() => ({ ...counts(bySport, favs), fav: favList.length }), [bySport, favs, favList]);
  // Ändert sich die Auswahl (Dialog "Meine Sportarten"), passt die Ansicht sofort: Ohne Auswahl gibt es keinen Schalter, eine nicht mehr sichtbare Sportart wird abgewählt.
  useEffect(() => { if (!mine && all) setAll(false); }, [mine, all]);
  useEffect(() => { if (sport !== "alle" && !vis.includes(sport)) setSport("alle"); }, [vis, sport]);
  // Stand geändert: Zeile kurz hervorheben und die letzte Änderung für die Parallelansicht merken.
  const prev = useRef(new Map<string, string>()), lastChange = useRef(new Map<string, string>()), [flash, setFlash] = useState<Set<string>>(new Set());
  useEffect(() => {
    const hit: string[] = [];
    for (const e of evs) { const k = `${e.a.score}:${e.b.score}`, was = prev.current.get(e.id); if (was !== undefined && was !== k && isLive(e)) { hit.push(e.id); lastChange.current.set(e.id, `${timeIn(new Date().toISOString(), tz)} Uhr · ${e.a.score ?? "–"}:${e.b.score ?? "–"}`); } prev.current.set(e.id, k); }
    if (!hit.length) return;
    // Das geöffnete Event rechts: Verlauf und Statistik kommen vom Server. Ändert sich sein Stand, werden sie neu geholt (höchstens alle 20 Sekunden).
    if (effRef.current && hit.includes(effRef.current) && Date.now() - lastRefresh.current > 20000) { lastRefresh.current = Date.now(); startNav(() => router.refresh()); }
    setFlash(new Set(hit)); const t = setTimeout(() => setFlash(new Set()), 1700); return () => clearTimeout(t);
  }, [evs, tz]);
  // Auswahl: Eine gewählte ID bleibt, solange das Event existiert. Kein Datenupdate wechselt sie. Nur ein Filterwechsel durch die Person sucht neu.
  const eff = wide ? (sel && evs.some((e) => e.id === sel) ? sel : pickSelection(shown, null, followed, now)) : null;
  useEffect(() => { if (wide && eff && sel !== eff) setSel(eff); }, [wide, eff, sel]);
  effRef.current = wide && !multiOn ? eff : null;
  const url = useCallback((o: { d?: string; e?: string | null; sport?: SportKey | "alle"; view?: View; sort?: SortMode; q?: string; mv?: string[]; all?: boolean } = {}) => {
    const p = new URLSearchParams(), s = o.sport ?? sport, v = o.view ?? view, g = o.sort ?? sort, qq = o.q ?? q, e = o.e === undefined ? paneFor : o.e, mv = o.mv ?? (multiOn ? multi : []);
    const dd = o.d ?? day; if (dd && dd !== days.find((x) => x.top === "Heute")?.key) p.set("d", dd);
    if (s !== "alle") p.set("s", s); if (mine && (o.all ?? all)) p.set("alle", "1"); if (v !== "alle" && !lockLive) p.set("v", v); if (g !== "zeit") p.set("g", g); if (qq) p.set("q", qq); if (e) p.set("e", e); if (mv.length) p.set("mv", mv.join(","));
    const qs = p.toString(); return qs ? `${base}?${qs}` : base;
  }, [sport, view, sort, q, paneFor, multi, multiOn, day, days, base, lockLive, mine, all]);
  // Filter stehen in der Adresse (Neuladen und Zurück behalten sie), ohne den Server zu fragen.
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } try { window.history.replaceState(null, "", url()); } catch { /* ohne Adresszugriff bleibt die Ansicht trotzdem richtig */ } }, [url]);
  // Rechte Seite: Kopf sofort aus den Listendaten, der Rest kommt für genau diese ID vom Server. Jede ID wird nur einmal angefragt.
  const asked = useRef<string | null>(paneFor);
  useEffect(() => { if (!wide || multiOn || !eff || eff === paneFor || asked.current === eff) return; asked.current = eff; startNav(() => router.replace(url({ e: eff }), { scroll: false })); }, [wide, multiOn, eff, paneFor, router, url]);
  useEffect(() => setGoDay(null), [day]);
  const toDay = (key: string, ev: MouseEvent) => { if (ev.metaKey || ev.ctrlKey) return; ev.preventDefault(); if (key === day) return; setGoDay(key); startNav(() => router.push(url({ d: key, e: null, mv: [] }), { scroll: false })); };
  const keepSel = (list: Ev[]) => { if (sel && !list.some((e) => e.id === sel)) setSel(null); };
  const pickSport = (s: SportKey | "alle") => { setSport(s); keepSel(applyFilter(view === "fav" ? evs : scoped, { sport: s, view, q, ...favs })); };
  const pickView = (v: View) => { setView(v); keepSel(applyFilter(v === "fav" ? evs : scoped, { sport, view: v, q, ...favs })); };
  /** Schalter zwischen "Meine" und "Alle Sportarten". Ändert nur die Ansicht, nie die gespeicherte Auswahl. Die Sportart springt dabei auf "alle" des gewählten Umfangs. */
  const pickScope = (a: boolean) => { const on = !!mine && a; setAll(on); setSport("alle"); keepSel(applyFilter(view === "fav" ? evs : scopeOf(evs, mine, on, (e) => isFav(e, favs)), { sport: "alle", view, q, ...favs })); };
  const open = (e: Ev, ev: MouseEvent) => {
    if (!wide || ev.metaKey || ev.ctrlKey) return; // schmal: normale Navigation zum Match Center
    ev.preventDefault();
    if (!multiOn) { setSel(e.id); return; }
    if (multi.includes(e.id)) setMulti(multi.filter((x) => x !== e.id)); else if (multi.length < MAX_MULTI) setMulti([...multi, e.id]); else setSwap(e.id);
  };
  const selEv = eff ? evs.find((e) => e.id === eff) ?? null : null, nextComp = selEv?.slug ? nextConfirmed(evs.filter((e) => e.slug === selEv.slug && e.id !== selEv.id), now) : null, next = nextConfirmed(bySport, now), sName = sport === "alle" ? "" : sportLabel(sport), mineOnly = !!mine && !all && sport === "alle", covered = sport === "alle" ? vis.some((k) => coverage.includes(k)) : coverage.includes(sport);
  // Namen der Sportarten ohne Datenquelle für den Hinweis: die gewählte, sonst die eigenen ohne Abdeckung.
  const noSrc = sport === "alle" ? vis.filter((k) => !coverage.includes(k)) : [sport], noSrcName = noSrc.map(sportLabel).join(", ").replace(/, ([^,]*)$/, " und $1");
  // Ladefehler nur zeigen, wenn sie eine sichtbare Sportart betreffen (ohne Zuordnung gelten sie für alle).
  const errors = allErrors.filter((x) => !x.sport || (sport === "alle" ? vis.includes(x.sport) : x.sport === sport)).map((x) => x.text);
  const sum = `${view === "fav" ? (mine && sport === "alle" ? "Favoriten aus allen Sportarten · " : "") : mineOnly ? (vis.length === 1 ? `${sportLabel(vis[0])} · ` : "Meine Sportarten · ") : ""}${sName ? `${sName} · ` : ""}${dateLabel} · ${shown.length} ${shown.length === 1 ? "Event" : "Events"}${cnt.live ? `, ${cnt.live} ${cnt.live === 1 ? "läuft" : "laufen"}` : ""}`;
  const empty = () => {
    if (!covered) return <div className="v-empty"><b>Für {noSrcName} ist noch keine Datenquelle angebunden</b>Es gibt hier deshalb noch keine echten Events. {noSrc.length === 1 ? ZIEL[noSrc[0]] ?? "" : ""} Anbieter und Rechte sind noch nicht geklärt. Die Demo zeigt mit erfundenen Paarungen, wie das hier aussehen könnte.<br /><Link className="btn" href={noSrc[0] === "mma" ? "/demo/kampfabend" : `/demo?s=${noSrc[0]}`}>{noSrc[0] === "mma" ? "Demo-Kampfabend öffnen" : "Demo-Sportabend öffnen"}</Link>{mine && !all && <> <button type="button" className="btn ghost" onClick={() => pickScope(true)}>Alle Sportarten zeigen</button></>}</div>;
    if (q) { const elsewhere = mine && !all && view !== "fav" ? applyFilter(evs, { sport: "alle", view, q, ...favs }).length : 0;
      return <div className="v-empty"><b>Keine Treffer für „{q}“{mine && !all ? " in deinen Sportarten" : ""}</b>Suche nach einem Team, einer Person oder einem Wettbewerb, zum Beispiel „Bayern“ oder „Premier“.{elsewhere > 0 && <><br /><button type="button" className="btn ghost" onClick={() => pickScope(true)}>In allen Sportarten suchen ({elsewhere} Treffer)</button></>}</div>; }
    if (view === "live") return <div className="v-empty"><b>{sName ? `Gerade läuft kein ${sName}` : "Gerade läuft nichts"}</b>{next ? <>Nächster bestätigter Start: <Link href={next.href} prefetch={false} style={{ fontWeight: 600 }}>{next.a.name}{next.solo ? "" : ` gegen ${next.b.name}`}</Link> um {timeIn(next.kickoff!, tz)} Uhr.</> : "Für diesen Tag steht kein weiterer bestätigter Start in den Daten."}{!lockLive && <><br /><button type="button" className="btn ghost" onClick={() => pickView("alle")}>Alle Events zeigen</button></>}</div>;
    if (view === "fav") return <div className="v-empty"><b>Noch nichts gemerkt</b>Tippe bei einem Event auf die Glocke oder den Stern. Es erscheint dann hier und unter Meine Tipps. Gespeichert wird nur auf diesem Gerät.<br /><button type="button" className="btn ghost" onClick={() => pickView("alle")}>Alle Events zeigen</button></div>;
    if (errors.length) return <div className="v-empty"><b>Für diese Ansicht fehlen Daten</b>Diese Quellen konnten nicht geladen werden: {errors.slice(0, 3).join(" · ")}. Das ist ein Ladefehler und heißt nicht, dass nichts stattfindet.<br /><button type="button" className="btn ghost" onClick={() => router.refresh()}>Erneut versuchen</button></div>;
    return <div className="v-empty"><b>{sName ? `Kein ${sName} an diesem Tag` : mineOnly ? "In deinen Sportarten steht an diesem Tag nichts an" : "Keine Events an diesem Tag"}</b>Wähle einen anderen Tag{sName ? " oder eine andere Sportart" : ""}.{mine && !all && <><br /><button type="button" className="btn ghost" onClick={() => pickScope(true)}>Alle Sportarten zeigen</button></>}</div>;
  };
  const head = (b: (typeof blocks)[number]) => sort === "zeit" ? <div className="v-blk-h">{b.label}<span className="n">{b.items.length}</span></div>
    : <div className="v-blk-h" data-sport={b.sport}>{b.slug ? <Link href={`/ligen/${b.slug}`} prefetch={false}><SIcon n={b.sport!} />{b.label}{b.country && <small>{b.country}</small>}</Link> : <><SIcon n={b.sport!} />{b.label}{b.country && <small>{b.country}</small>}</>}<span className="n">{b.items.length}</span></div>;
  const multiEvs = multi.map((id) => evs.find((e) => e.id === id)).filter((e): e is Ev => !!e);
  return (<div className="v-split"><NudgeWhile on={pending} />{/* Sicherheitsnetz für Wechsel über den Router (Tag, geöffnetes Event), siehe components/Pending.tsx */}
    <div className="v-list">
      <header className="v-top"><h1>{title}</h1><span className="d">{dateLabel}</span>
        <span className="r"><button type="button" className={`ib${searching ? " on" : ""}`} aria-label="Suche" aria-expanded={searching} onClick={() => { setSearching(!searching); if (searching) setQ(""); }}><SIcon n="suche" /></button>
          <button type="button" className={`ib${view === "fav" ? " on" : ""}`} aria-label="Nur Favoriten zeigen" aria-pressed={view === "fav"} disabled={lockLive} onClick={() => pickView(view === "fav" ? "alle" : "fav")}><SIcon n="stern" fill={view === "fav"} /></button>
          <button type="button" className="ib menu" aria-label="Menü öffnen" onClick={() => window.dispatchEvent(new Event("v-menu"))}><SIcon n="menu" /></button></span></header>
      {demo && <div className="v-demo">Demo · Beispieldaten. Alle Paarungen, Personen und Stände sind erfunden.</div>}
      {searching && <div className="v-search" role="search"><input type="search" autoFocus value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} placeholder="Team, Person oder Wettbewerb" aria-label="Team, Person oder Wettbewerb suchen" enterKeyHint="search" /></div>}
      {days.length > 1 && <nav className="v-days" aria-label="Tag wählen">{days.map((d) => <Link key={d.key} href={url({ d: d.key, e: null, mv: [] })} prefetch={false} scroll={false} className={`v-day${(goDay ?? day) === d.key ? " on" : ""}${pending && goDay === d.key ? " busy" : ""}`} aria-current={day === d.key ? "date" : undefined} onClick={(ev) => toDay(d.key, ev)}>{d.top}<b>{d.num}</b></Link>)}</nav>}
      <div className="v-sports" role="group" aria-label="Sportart">
        <EditSportsChip label={mine ? `Meine Sportarten ändern (${mineLabel(mine)})` : "Meine Sportarten wählen"} />
        {mine && <button type="button" aria-pressed={!all && sport === "alle"} className={`v-sp${!all && sport === "alle" ? " on" : ""}`} data-scope="meine" title={`Meine Sportarten: ${mineLabel(mine)}`} onClick={() => pickScope(false)}><SIcon n="profil" />Meine</button>}
        <button type="button" aria-pressed={wideScope && sport === "alle"} className={`v-sp${wideScope && sport === "alle" ? " on" : ""}`} data-scope="alle" data-sport="alle" onClick={() => pickScope(true)}><SIcon n="alle" />Alle</button>
        {(mine && !all && vis.length === 1 ? [] : vis).map((k) => <button key={k} type="button" aria-pressed={sport === k} className={`v-sp${sport === k ? " on" : ""}`} data-sport={k} onClick={() => pickSport(k)}><SIcon n={k} />{sportLabel(k)}</button>)}</div>
      <div className="v-filters">
        {!lockLive && <div className="v-sw" role="group" aria-label="Ansicht">
          <button type="button" className={view === "alle" ? "on" : ""} aria-pressed={view === "alle"} onClick={() => pickView("alle")}>Alle <i>{cnt.all}</i></button>
          <button type="button" className={view === "live" ? "on pk" : ""} aria-pressed={view === "live"} onClick={() => pickView("live")}>Live <i>{cnt.live}</i></button>
          <button type="button" className={view === "fav" ? "on" : ""} aria-pressed={view === "fav"} onClick={() => pickView("fav")}>Favoriten <i>{track ? cnt.fav : ""}</i></button></div>}
        <div className="v-sw" role="group" aria-label="Sortierung" style={lockLive ? { flex: 1 } : undefined}>
          <button type="button" className={sort === "zeit" ? "on" : ""} aria-pressed={sort === "zeit"} onClick={() => setSort("zeit")}>Uhrzeit</button>
          <button type="button" className={sort === "liga" ? "on" : ""} aria-pressed={sort === "liga"} onClick={() => setSort("liga")}>Liga</button></div>
      </div>
      <p className="v-sum" aria-live="polite">{sum}</p>
      {variant}
      {errors.length > 0 && shown.length > 0 && <div className="note" style={{ marginBottom: 10, fontSize: 13 }}><b>Ladefehler:</b> {errors.slice(0, 3).join(" · ")}{errors.length > 3 ? ` · und ${errors.length - 3} weitere` : ""}. Spiele dieser Wettbewerbe können fehlen.</div>}
      {polled > LIVE_BATCH && <div className="note" style={{ marginBottom: 10, fontSize: 13 }}>Mehr als {LIVE_BATCH} Spiele im Zeitfenster. Die Stände werden reihum aktualisiert, jedes Spiel etwa alle {Math.ceil(polled / LIVE_BATCH) * 15} Sekunden.</div>}
      {liveDown && <div className="note" role="status" style={{ marginBottom: 10, fontSize: 13 }}><b>Live-Quelle antwortet gerade nicht.</b> Du siehst den letzten gespeicherten Stand. Ein laufendes Spiel trägt „verzögert“, sobald sein Stand älter als drei Minuten ist.</div>}
      {pending && goDay ? <div className="v-blk" aria-busy="true">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="v-skel" />)}</div>
        : shown.length === 0 ? empty()
        : blocks.map((b) => <section key={b.key} className="v-blk" aria-label={b.label}>{head(b)}<ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {b.items.map((e) => <EventRow key={e.id} e={e} tz={tz} now={now} showComp={sort === "zeit"} sel={multiOn ? multi.includes(e.id) : eff === e.id} flash={flash.has(e.id)} fav={teamSet.has(e.a.name) || teamSet.has(e.b.name)} track={track?.[e.id]} onOpen={open} onBell={onBell} onStar={onStar} />)}</ul></section>)}
      {view !== "live" && footer}
    </div>
    <aside className="v-pane" aria-label="Geöffnetes Event">
      <div className="v-bar" style={{ marginBottom: 10 }}><span className="mu" style={{ fontWeight: 600 }}>{multiOn ? `Parallel verfolgen · ${multiEvs.length} von ${MAX_MULTI}` : "Geöffnetes Event"}</span>
        <span className="r"><button type="button" className={`btn ghost${multiOn ? " on" : ""}`} style={{ minHeight: 44, padding: "6px 12px" }} aria-pressed={multiOn} onClick={() => { const on = !multiOn; setMultiOn(on); if (on && !multi.length && eff) setMulti([eff]); }}><SIcon n="vier" size={18} />{multiOn ? "Einzelansicht" : "Parallel verfolgen"}</button></span></div>
      {multiOn ? <>
        {swap && <div className="v-box an"><h3>Vier Felder sind belegt. Welches Event soll ersetzt werden?</h3>{multiEvs.map((e) => <button key={e.id} type="button" className="btn ghost" style={{ margin: "0 6px 6px 0" }} onClick={() => { setMulti(multi.map((x) => (x === e.id ? swap : x))); setSwap(null); }}>{e.a.name}{e.solo ? "" : ` – ${e.b.name}`}</button>)}<button type="button" className="btn ghost" onClick={() => setSwap(null)}>Abbrechen</button></div>}
        {multiEvs.length === 0 ? <div className="v-empty"><b>Wähle links bis zu vier Events</b>Jedes Feld zeigt Stand, Spielabschnitt, letzte Änderung und Datenalter. Ein veralteter Stand in einem Feld hält die anderen nicht auf.</div>
          : <div className={`v-mv n${multiEvs.length}`}>{multiEvs.map((e) => <MatchHead key={e.id} e={e} tz={tz} now={now} small source={e.demo ? undefined : sourceOf(e.slug)} track={track?.[e.id]} onBell={onBell}>
              <div className="vh-sub">{lastChange.current.get(e.id) ? `Letzte Änderung ${lastChange.current.get(e.id)}` : e.note ?? "Keine Änderung seit dem Öffnen"}</div>
              <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 6 }}><Link className="btn ghost" style={{ minHeight: 44 }} href={e.href} prefetch={false}>Match Center</Link><button type="button" className="btn ghost" style={{ minHeight: 40 }} onClick={() => setMulti(multi.filter((x) => x !== e.id))}>Entfernen</button></div></MatchHead>)}</div>}
      </> : selEv ? <>
        <MatchHead e={selEv} tz={tz} now={now} source={selEv.demo ? undefined : sourceOf(selEv.slug)} track={track?.[selEv.id]} onBell={onBell} onStar={onStar} />
        {nextComp && <Link href={nextComp.href} prefetch={false} className="v-link" style={{ marginBottom: 12 }} onClick={(ev) => open(nextComp, ev)}><SIcon n="uhr" /><span><small>Nächster Termin in diesem Wettbewerb</small><b>{nextComp.a.name} gegen {nextComp.b.name} · {timeIn(nextComp.kickoff!, tz)} Uhr</b></span></Link>}
        {paneFor === selEv.id ? pane : <div className="v-box" aria-busy="true"><div className="v-skel" style={{ border: 0, borderRadius: 8 }} /><div className="v-skel" style={{ borderRadius: 8 }} /></div>}
      </> : <div className="v-empty"><b>Kein Event in dieser Ansicht</b>Wähle links ein Event, eine andere Sportart oder einen anderen Tag.</div>}
    </aside>
  </div>);
}
