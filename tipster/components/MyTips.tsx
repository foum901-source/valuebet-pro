"use client";
import Link from "@/components/Link";
import { useEffect, useMemo, useRef, useState } from "react";
import { EventRow } from "@/components/EventRow";
import { SIcon } from "@/components/SportIcon";
import { MenuButton } from "@/components/Shell";
import { snapOf, useActions } from "@/components/useTrack";
import { toast, useNow, useViewer } from "@/components/Viewer";
import { LIVE_ID } from "@/lib/live";
import { inMine } from "@/lib/prefs";
import type { Ev } from "@/lib/sport";
import { countsFor, groupByDay, isTippFilter, listFor, trackLabel, type Snap, type TippFilter, type Track } from "@/lib/track";
import { ymdIn } from "@/lib/tz";
type Mine = { f: string; pick: "H" | "D" | "A"; kickoff: string; home: string | null; away: string | null; league: string | null; status: "offen" | "richtig" | "falsch" };
const FILTERS: [TippFilter, string][] = [["alle", "Alle"], ["getippt", "Getippt"], ["glocke", "Nur Glocke"], ["fav", "Favoriten"]];
const evOf = (s: Snap, asOf: string): Ev => ({ id: s.id, sport: s.sport, comp: s.comp, a: { name: s.a, score: null }, b: { name: s.b, score: null }, state: "pre", kickoff: s.kickoff, timeKind: s.timeKind, asOf, href: s.href, demo: s.demo });
const pickLabel = (p: "H" | "D" | "A", a: string, b: string) => (p === "H" ? `Sieg ${a}` : p === "A" ? `Sieg ${b}` : "Unentschieden");
/** Meine Tipps: der persönliche Tagesplan. Stern, Glocke und Tipp sind drei getrennte Zustände; die Glocke allein erzeugt einen Eintrag ohne Tipp. Gespeichert auf diesem Gerät. */
export default function MyTips({ upcoming, tz, nowIso, initial }: { upcoming: Ev[]; tz: string; nowIso: string; initial?: string }) {
  const { guest } = useViewer(), now = useNow(Date.parse(nowIso)), { track, onBell, onStar, tipp } = useActions();
  const [f, setF] = useState<TippFilter>(isTippFilter(initial) ? initial : "alle"), [picker, setPicker] = useState(false), [ask, setAsk] = useState<Ev | null>(null), [choice, setChoice] = useState<"H" | "D" | "A" | null>(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [status, setStatus] = useState<Record<string, Mine["status"]>>({});
  // Freigegebene Geräte: echte Tipps vom Server übernehmen (sie zählen für Rangliste und Bilanz). Gäste lösen keine Abfrage aus.
  useEffect(() => {
    if (guest || track === null) return;
    let off = false;
    fetch("/api/tipp?mine=1", { cache: "no-store" }).then((r) => r.json()).then((j: { tips?: Mine[] }) => {
      if (off || !Array.isArray(j?.tips)) return;
      const st: Record<string, Mine["status"]> = {};
      for (const t of j.tips) { if (!LIVE_ID.test(t.f) || !t.home || !t.away) continue; st[t.f] = t.status; const label = pickLabel(t.pick, t.home, t.away); if (track[t.f]?.tipp !== label) tipp({ id: t.f, sport: "fussball", comp: t.league ?? "", a: t.home, b: t.away, kickoff: t.kickoff, timeKind: "bestaetigt", href: `/spiel/${encodeURIComponent(t.f)}?d=${t.kickoff.slice(0, 10).replaceAll("-", "")}` }, label); }
      setStatus(st);
    }).catch(() => {});
    return () => { off = true; };
  }, [guest, track === null]); // eslint-disable-line react-hooks/exhaustive-deps
  const byId = useMemo(() => new Map(upcoming.map((e) => [e.id, e])), [upcoming]);
  // Demo-Events stehen in einem eigenen Abschnitt und zählen in keinem Zähler mit (erfundene Daten nie mit echten vermischen).
  const real = useMemo(() => Object.fromEntries(Object.entries(track ?? {}).filter(([, t]) => !t.snap.demo)), [track]), demoOnly = useMemo(() => Object.fromEntries(Object.entries(track ?? {}).filter(([, t]) => t.snap.demo)), [track]);
  const list = useMemo(() => listFor(real, f), [real, f]), demoList = useMemo(() => listFor(demoOnly, f), [demoOnly, f]), cnt = countsFor(real), today = ymdIn(new Date(now), tz), tomorrow = ymdIn(new Date(now + 86400e3), tz);
  const groups = groupByDay(list, (iso) => ymdIn(new Date(iso), tz));
  const dayName = (k: string) => (k === "offen" ? "Zeit offen" : k === today ? "Heute" : k === tomorrow ? "Morgen" : new Date(Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8), 12)).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }));
  const sub = (t: Track) => `${t.snap.demo ? "Demo · Beispieldaten · " : ""}${trackLabel(t)}${t.tipp && status[t.snap.id] ? ` · ${status[t.snap.id] === "offen" ? "noch offen" : status[t.snap.id]}` : t.tipp && t.snap.demo ? " · Demo, zählt nirgends" : ""}${t.bell && !t.tipp ? " · In der App gemerkt" : ""}`;
  const open = (e: Ev) => { setMsg(""); setChoice(null); setAsk(e); };
  const dlg = useRef<HTMLElement>(null);
  useEffect(() => { if (ask) dlg.current?.focus(); }, [ask]);
  const confirm = async () => {
    if (!ask || !choice) return;
    const label = pickLabel(choice, ask.a.name, ask.b.name);
    if (ask.demo) { tipp(snapOf(ask), label); toast("Demo-Tipp gespeichert. Er zählt für keine Rangliste."); setAsk(null); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/tipp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ f: ask.id, pick: choice }) }), j = await r.json().catch(() => ({}));
      if (!r.ok) setMsg(j?.text ?? "Der Tipp konnte nicht gespeichert werden."); else { tipp(snapOf(ask), label); setStatus({ ...status, [ask.id]: "offen" }); toast("Tipp abgegeben. Die Glocke bleibt davon unberührt."); setAsk(null); }
    } catch { setMsg("Keine Verbindung. Der Tipp wurde nicht gespeichert."); }
    setBusy(false);
  };
  // Vorschläge zuerst aus den eigenen Sportarten. Steht dort nichts an, kommen alle (die Auswahl soll nie leer wirken). Demo-Events stehen nie in der echten Auswahl.
  const { mine: mySports } = useViewer(), cand = upcoming.filter((e) => !e.demo && e.state === "pre" && !track?.[e.id]), candMine = cand.filter((e) => inMine(e.sport, mySports)), next = (candMine.length ? candMine : cand).slice(0, 14);
  const rowEv = (t: Track) => byId.get(t.snap.id) ?? evOf(t.snap, nowIso);
  // Tipp nur anbieten, wo er auch angenommen wird: Demo-Events (bleiben lokal) und echte Spiele mit auswertbaren Modellwerten. Unbekannt (älterer Eintrag): nur Fußball, der Server prüft ohnehin.
  const canAsk = (e: Ev) => e.state === "pre" && !e.solo && (e.demo || (e.tipp ?? e.sport === "fussball"));
  // Leerer Plan: Die Auswahl kommender Events steht sofort da, ohne weiteren Tipp.
  const forced = track !== null && list.length === 0 && f === "alle", showPicker = picker || forced;
  return (<>
    <header className="v-top"><h1>Meine Tipps</h1><span className="d">Auf diesem Gerät</span><span className="r"><MenuButton /></span></header>
    <div className="v-filters"><div className="v-sw" role="group" aria-label="Filter" style={{ flex: 1, overflowX: "auto" }}>{FILTERS.map(([k, l]) => <button key={k} type="button" className={f === k ? "on" : ""} aria-pressed={f === k} onClick={() => setF(k)}>{l} <i>{track ? cnt[k] : ""}</i></button>)}</div></div>
    <p className="v-sum">Stern merkt einen Favoriten. Die Glocke verfolgt ein Event, auch ohne Tipp. Ein Tipp entsteht nur, wenn du ihn ausdrücklich abgibst.</p>
    {ask && <section ref={dlg} tabIndex={-1} className="v-box an" role="dialog" aria-labelledby="tipp-titel" onKeyDown={(ev) => { if (ev.key === "Escape") setAsk(null); }}><h3 id="tipp-titel">Tipp abgeben: {ask.a.name} gegen {ask.b.name}</h3>
      {guest && !ask.demo ? <div>Tipps zählen für die Rangliste und brauchen ein freigegebenes Gerät. Merken mit Glocke und Stern geht ohne. <Link href="/zugang" style={{ fontWeight: 600 }}>Zugang anfragen</Link></div> : <>
        <div className="v-sw" role="group" aria-label="Ausgang wählen" style={{ background: "var(--s1)" }}>{(["H", "D", "A"] as const).map((k) => <button key={k} type="button" className={choice === k ? "on pk" : ""} aria-pressed={choice === k} onClick={() => setChoice(k)}>{pickLabel(k, ask.a.name, ask.b.name)}</button>)}</div>
        <div className="v-src">Nur Punkte, kein Geld. {ask.demo ? "Demo-Tipps bleiben auf diesem Gerät und zählen nirgends." : "Änderbar bis zum Beginn."}</div></>}
      {msg && <div role="alert" style={{ color: "var(--bad)", marginTop: 8, fontWeight: 600 }}>{msg}</div>}
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>{!(guest && !ask.demo) && <button type="button" className="btn" disabled={!choice || busy} onClick={confirm}>{busy ? "Speichert …" : "Tipp bestätigen"}</button>}<button type="button" className="btn ghost" onClick={() => setAsk(null)}>Abbrechen</button></div></section>}
    {track === null ? <div className="v-blk" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="v-skel" />)}</div>
      : list.length === 0 ? <div className="v-empty"><b>{f === "alle" ? "Dein Plan ist noch leer" : f === "getippt" ? "Noch kein Tipp abgegeben" : f === "glocke" ? "Kein Event nur mit Glocke" : "Noch kein Favorit mit Stern"}</b>
          {f === "alle" ? "Wähle unten ein kommendes Event. Die Glocke setzt es auf deinen Plan, ohne dass du tippen musst." : <>In dieser Ansicht gibt es noch keinen Eintrag.<br /><button type="button" className="btn" onClick={() => setPicker(true)}>Spiel auswählen</button></>}</div>
        : groups.map((g) => <section key={g.key} className="v-blk" aria-label={dayName(g.key)}><div className="v-blk-h">{dayName(g.key)}<span className="n">{g.items.length}</span></div><ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {g.items.map((t) => { const e = rowEv(t); return <EventRow key={t.snap.id} e={e} tz={tz} now={now} showComp allActions track={t} label={sub(t)} onBell={onBell} onStar={onStar} onTipp={canAsk(e) ? open : undefined} />; })}</ul></section>)}
    {demoList.length > 0 && <section className="v-blk" aria-label="Demo-Events"><div className="v-blk-h">Demo · Beispieldaten<span className="n">{demoList.length}</span></div>
      <div className="v-newsrow" style={{ minHeight: 0 }}><small>Erfundene Events aus dem Demo-Sportabend. Sie zählen in keinem Zähler, keiner Rangliste und keiner Bilanz.</small></div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>{demoList.map((t) => { const e = rowEv(t); return <EventRow key={t.snap.id} e={e} tz={tz} now={now} showComp allActions track={t} label={sub(t)} onBell={onBell} onStar={onStar} onTipp={canAsk(e) ? open : undefined} />; })}</ul></section>}
    {track !== null && list.length > 0 && !showPicker && <button type="button" className="btn ghost" style={{ width: "100%", marginBottom: 12 }} onClick={() => setPicker(true)}><SIcon n="plus" size={18} />Weiteres Spiel auswählen</button>}
    {showPicker && <section className="v-blk" aria-label="Spiel auswählen"><div className="v-blk-h">Spiel auswählen{forced ? <span className="n">{next.length}</span> : <button type="button" className="ib" style={{ marginLeft: "auto" }} aria-label="Auswahl schließen" onClick={() => setPicker(false)}><SIcon n="x" /></button>}</div>
      {next.length ? <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>{next.map((e) => <EventRow key={e.id} e={e} tz={tz} now={now} showComp allActions track={track?.[e.id]} onBell={onBell} onStar={onStar} />)}</ul> : <div className="v-newsrow"><small>Für heute und morgen stehen keine weiteren Events in den Daten. Über Heute findest du alle Tage.</small></div>}
      <Link href="/" className="v-newsrow" style={{ fontWeight: 600 }}>Alle Events im Sporttag ansehen</Link></section>}
    <div className="note" style={{ fontSize: 13 }}>Stern und Glocke liegen nur auf diesem Gerät. {guest ? "Push-Meldungen gibt es noch nicht: „In der App gemerkt · Push aus“." : <>Pünktliche Erinnerungen gibt es noch nicht: Auch mit verknüpftem Telegram fehlt dafür der Zeitgeber (siehe <Link href="/einstellungen" style={{ fontWeight: 600 }}>Einstellungen</Link>). Sicher ist: in der App gemerkt, Push aus.</>}</div>
  </>);
}
