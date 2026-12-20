"use client";
import Link from "@/components/Link";
import { useEffect, useMemo, useState } from "react";
import { SIcon } from "@/components/SportIcon";
import { useActions } from "@/components/useTrack";
import { toast } from "@/components/Viewer";
import { callRound, cardTotals, dueOnStart, emptyCard, lockCard, parseCard, reminderFor, running, type Bout, type Card, type RoundCall } from "@/lib/fight";
import { cardSum, completedRounds, fightOutcome } from "@/lib/result";
import type { Ev } from "@/lib/sport";
import { timeIn } from "@/lib/tz";
const CARDS = "tp_card";
const loadCards = (): Record<string, Card> => { try { const v = JSON.parse(localStorage.getItem(CARDS) ?? "{}"); return v && typeof v === "object" ? Object.fromEntries(Object.entries(v).slice(0, 60).map(([k, c]) => [k, parseCard(c)])) : {}; } catch { return {}; } };
/** Fight Night Center (Demo): Reihenfolge der Kämpfe, Status des laufenden Kampfs, Glocke mit Erinnerung am Vorkampf, Gegnerwechsel und eigene Rundenwertung. Alle Meldungen sind lokale Testmeldungen. */
export default function FightNight({ card: card0, events, tz, focus }: { card: Bout[]; events: Ev[]; tz: string; focus?: string }) {
  const { track, onBell } = useActions();
  const [card, setCard] = useState<Bout[]>(card0), [sent, setSent] = useState<Set<string>>(new Set()), [ok, setOk] = useState(false), [cards, setCards] = useState<Record<string, Card>>({}), [pick, setPick] = useState<string>(focus && card0.some((b) => b.id === focus && b.status !== "pre") ? focus : card0.find((b) => b.status === "live")?.id ?? card0[0].id);
  useEffect(() => { setCards(loadCards()); }, []);
  const bells = useMemo(() => new Set(card.filter((b) => track?.[b.id]?.bell).map((b) => b.id)), [card, track]);
  const evOf = (id: string) => events.find((e) => e.id === id), order = running(card), no = (id: string) => order.findIndex((b) => b.id === id) + 1;
  const saveCards = (n: Record<string, Card>) => { setCards(n); try { localStorage.setItem(CARDS, JSON.stringify(n)); } catch { /* bleibt nur in dieser Ansicht */ } };
  const start = (id: string) => {
    const due = dueOnStart(card, id, bells, sent);
    setCard(card.map((b) => (b.id === id ? { ...b, status: "live", timeKind: "bestaetigt", startsAt: new Date().toISOString(), result: { ...b.result, round: 1 } } : b.status === "live" ? { ...b, status: "post", result: { ...b.result, method: "punkte", winner: "a" } } : b)));
    if (due.length) { setSent(new Set([...sent, ...due.map((d) => d.bout.id)])); toast(`Demo-Testmeldung: Kampf ${no(id)} hat begonnen. Dein gemerkter Kampf ${due[0].bout.a} gegen ${due[0].bout.b} ist als Nächstes dran.`); }
    else toast(`Demo: Kampf ${no(id)} hat begonnen. Dafür war keine Erinnerung fällig.`);
  };
  const cancel = (id: string) => { setCard(card.map((b) => (b.id === id ? { ...b, status: "abgesagt" } : b))); toast("Demo: Kampf abgesagt. Erinnerungen wurden auf die neue Reihenfolge umgestellt."); };
  const next = order.find((b) => b.status === "pre"), sel = card.find((b) => b.id === pick)!, done = completedRounds(sel.result), mine = cards[sel.id] ?? emptyCard(), tot = cardTotals(mine, sel.result);
  const when = (b: Bout) => b.status === "abgesagt" ? "Abgesagt" : b.status === "post" ? fightOutcome(b.result, b.a, b.b) ?? "Beendet" : b.status === "live" ? `Läuft · Runde ${b.result.round} von ${b.result.rounds}` : b.timeKind === "bestaetigt" && b.startsAt ? `${timeIn(b.startsAt, tz)} Uhr` : b.timeKind === "geschaetzt" && b.startsAt ? `ca. ${timeIn(b.startsAt, tz)} Uhr · Termin geschätzt` : b.timeKind === "anschluss" ? "Im Anschluss · keine feste Uhrzeit" : "Zeit offen";
  const call = (i: number, c: RoundCall) => saveCards({ ...cards, [sel.id]: callRound(mine, i, mine.calls[i] === c ? null : c, sel.result) });
  return (<>
    <section className="v-box" aria-label="Fightcard"><h3>Fightcard in aktueller Reihenfolge</h3>
      {card.slice().sort((x, y) => x.order - y.order).map((b) => { const e = evOf(b.id), rem = bells.has(b.id) ? reminderFor(card, b.id) : null; return (
        <div key={b.id} className={`v-fc${b.status === "live" ? " is-live" : b.status === "abgesagt" ? " off" : ""}`}>
          <span className="no">{b.status === "abgesagt" ? "–" : no(b.id)}</span>
          <span className="bd"><b>{b.a} gegen {b.b}</b>{b.main && <span className="badge pk" style={{ marginLeft: 6 }}>Hauptkampf</span>}<small>{b.cls}{b.title ? " · Titelkampf" : ""} · {b.result.rounds} Runden</small><small>{when(b)}</small>
            {rem && <small style={{ color: "var(--tx)", fontWeight: 600 }}>{rem.kind === "ok" ? `Glocke an: Du wirst erinnert, sobald Kampf ${no(rem.bout.id)} (${rem.bout.a} gegen ${rem.bout.b}) beginnt.${rem.exact ? "" : " Dessen Beginn hat keine feste Uhrzeit."}` : `Glocke an: ${rem.why}`}{sent.has(b.id) ? " Die Testmeldung wurde bereits einmal ausgelöst." : ""}</small>}</span>
          {b.status !== "pre" && <button type="button" className={`ib${pick === b.id ? " on" : ""}`} aria-pressed={pick === b.id} aria-label={`Rundenwertung für ${b.a} gegen ${b.b}`} onClick={() => setPick(b.id)}><SIcon n="check" /></button>}
          {e && b.status === "pre" && <button type="button" className={`ib${bells.has(b.id) ? " on" : ""}`} aria-pressed={bells.has(b.id)} aria-label={`${b.a} gegen ${b.b}: ${bells.has(b.id) ? "Glocke aus" : "mit Glocke verfolgen"}`} onClick={() => onBell(e)}><SIcon n="glocke" fill={bells.has(b.id)} /></button>}
          {e && <Link className="ib" href={e.href} prefetch={false} aria-label={`${b.a} gegen ${b.b} öffnen`}><SIcon n="chev" /></Link>}
        </div>); })}
      <div className="v-src">Quelle: Demo-Fightcard (erfunden). Geschätzte Zeiten sind als Schätzung gekennzeichnet und nie ein bestätigter Start.</div>
    </section>
    {card.some((b) => b.changed) && <section className="v-box an"><h3>Gegnerwechsel im Hauptkampf</h3>
      <div>{card.find((b) => b.changed)!.changed} Deine Glocke gilt für den Platz im Programm, nicht für eine bestimmte Paarung. Es wurde kein Tipp und keine neue Vorhersage in deinem Namen angelegt.</div>
      <div style={{ marginTop: 10 }}>{ok ? <span className="badge fl">Neue Paarung bestätigt</span> : <button type="button" className="btn" onClick={() => { setOk(true); toast("Demo: Neue Paarung bestätigt. Deine Glocke bleibt beim Hauptkampf."); }}>Neue Paarung bestätigen</button>}</div></section>}
    <section className="v-box" aria-label="Eigene Rundenwertung"><h3>Deine Rundenwertung: {sel.a} gegen {sel.b}</h3>
      {done === 0 ? <div className="mu">Noch keine vollständig ausgetragene Runde. Gewertet wird erst, wenn eine Runde zu Ende ist.</div>
        : Array.from({ length: done }, (_, i) => <div key={i} className="v-rc"><span className="rn">Runde {i + 1}</span>
          <button type="button" disabled={mine.locked} aria-pressed={mine.calls[i] === "a"} onClick={() => call(i, "a")}>{sel.a} 10:9</button><button type="button" disabled={mine.locked} aria-pressed={mine.calls[i] === "even"} onClick={() => call(i, "even")}>10:10</button><button type="button" disabled={mine.locked} aria-pressed={mine.calls[i] === "b"} onClick={() => call(i, "b")}>{sel.b} 10:9</button></div>)}
      {sel.result.rounds > done && <div className="v-src">{sel.result.method && sel.result.method !== "punkte" && sel.result.method !== "unentschieden" ? `Der Kampf endete in Runde ${sel.result.round}. Diese und alle späteren Runden erhalten keine Wertung.` : `Runde ${done + 1} läuft oder steht noch aus und kann noch nicht gewertet werden.`}</div>}
      {tot.scored > 0 && <div className="v-kv" style={{ borderTop: "1px solid var(--bd)", marginTop: 6 }}><span>Deine Karte ({tot.scored} {tot.scored === 1 ? "Runde" : "Runden"}){mine.locked ? " · fixiert" : ""}</span><b>{tot.a}:{tot.b}</b></div>}
      {tot.scored > 0 && !mine.locked && <button type="button" className="btn ghost" style={{ marginTop: 8 }} onClick={() => saveCards({ ...cards, [sel.id]: lockCard(mine) })}>Wertung fixieren und vergleichen</button>}
      {mine.locked && (sel.result.official ? <>{sel.result.official.map((j) => { const s = cardSum(j.calls); return <div key={j.judge} className="v-kv"><span>{j.judge}: {j.calls.map((c, i) => `R${i + 1} ${c === "a" ? "10:9" : c === "b" ? "9:10" : "10:10"}`).join(" · ")}</span><b>{s.a}:{s.b}</b></div>; })}<div className="v-src">Offizielle Wertungszettel der Demo. Deine Karte bleibt privat auf diesem Gerät.</div></>
        : <div className="v-src">Für diesen Kampf sind noch keine offiziellen Wertungen veröffentlicht. Deine Karte bleibt sichtbar und privat auf diesem Gerät.</div>)}
    </section>
    <section className="v-box" aria-label="Demo-Schalter"><h3>Demo-Schalter (lokale Testmeldungen)</h3>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {next && <button type="button" className="btn ghost" onClick={() => start(next.id)}>Kampf {no(next.id)} beginnt</button>}
        {next && order.filter((b) => b.status === "pre").length > 1 && <button type="button" className="btn ghost" onClick={() => cancel(next.id)}>Kampf {no(next.id)} absagen</button>}
        <button type="button" className="btn ghost" onClick={() => { setCard(card0); setSent(new Set()); setOk(false); }}>Zurücksetzen</button></div>
      <div className="v-src">Hier wird nichts versendet. Die Schalter zeigen, wie Erinnerungen an der aktuellen Reihenfolge hängen und nach einer Absage neu zugeordnet werden.</div></section>
  </>);
}
