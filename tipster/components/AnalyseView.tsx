"use client";
import Link from "@/components/Link";
import { useEffect, useState } from "react";
import { changedSince, readSnap, type Analyse, type ReadSnap, MODELL_HINWEIS } from "@/lib/analyse";
const KEY = "tp_an", LVL = "tp_level";
const pct = (p: number) => `${Math.round(p * 100)} %`;
/** Analyse mit Kernaussage, den drei wichtigsten belegten Einflussfaktoren, Gegenargument, Datenstand und Unsicherheit.
 *  Umschalter Einfach/Detailliert (gleiche Fakten, andere Tiefe) und "Was hat sich geändert?" seit der zuletzt gelesenen Fassung (nur auf diesem Gerät). */
export default function AnalyseView({ id, a, stand, compact, compareHref }: { id: string; a: Analyse; stand: string; compact?: boolean; compareHref?: string }) {
  const [detail, setDetail] = useState(false), [prev, setPrev] = useState<ReadSnap | null | undefined>(undefined), [showDiff, setShowDiff] = useState(false);
  useEffect(() => {
    try {
      setDetail(localStorage.getItem(LVL) === "detail");
      const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, ReadSnap>, p = all[id] && typeof all[id].at === "string" && all[id].p && typeof all[id].p === "object" ? all[id] : null;
      setPrev(p);
      if (a.probs.length) { const next = { ...all, [id]: readSnap(a, new Date().toISOString()) }, ids = Object.keys(next); for (const k of ids.sort((x, y) => String(next[y].at).localeCompare(String(next[x].at))).slice(120)) delete next[k]; localStorage.setItem(KEY, JSON.stringify(next)); }
    } catch { setPrev(null); }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const level = (d: boolean) => { setDetail(d); try { localStorage.setItem(LVL, d ? "detail" : "einfach"); } catch { /* gilt dann nur für diese Ansicht */ } };
  const diff = prev ? changedSince(prev, a) : [], when = prev ? new Date(prev.at).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
  if (a.kind === "keine") return <section className="v-box an"><p className="v-kern">{a.kern}</p><div>{a.einfach}</div><div className="v-src">Es fehlt: {a.fehlt.join(", ")}.</div></section>;
  return (<section className="v-box an" aria-label="Analyse">
    <p className="v-kern">{a.kern}</p>
    {!detail && <div>{a.einfach}</div>}
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "10px 0" }}>
      <div className="v-sw" role="group" aria-label="Erklärtiefe" style={{ background: "var(--s1)" }}><button type="button" className={detail ? "" : "on"} aria-pressed={!detail} onClick={() => level(false)}>Einfach</button><button type="button" className={detail ? "on" : ""} aria-pressed={detail} onClick={() => level(true)}>Detailliert</button></div>
      {!compact && <button type="button" className="btn ghost" style={{ minHeight: 44, background: "var(--s1)" }} aria-expanded={showDiff} onClick={() => setShowDiff(!showDiff)}>Was hat sich geändert?</button>}
      {compareHref && <Link href={compareHref} prefetch={false} className="btn ghost" style={{ minHeight: 44, background: "var(--s1)" }}>Vergleich</Link>}
    </div>
    {showDiff && <div className="v-box" style={{ marginBottom: 10 }}>{prev === undefined ? "Lädt …" : !prev ? "Du liest diese Analyse zum ersten Mal auf diesem Gerät. Ab jetzt merke ich mir die Fassung und zeige dir beim nächsten Mal, was sich wesentlich geändert hat."
      : diff.length ? <><b>Seit deiner letzten Fassung vom {when} Uhr:</b>{diff.map((d) => <div key={d.label} className="v-kv"><span>{d.label}</span><b>{pct(d.vorher)} → {pct(d.jetzt)}</b></div>)}<div className="v-src">Mögliche Gründe: neue Tabellenwerte der Quelle oder eine geänderte Modellrechnung. Verschiebungen unter drei Prozentpunkten werden nicht gemeldet.</div></>
        : `Seit deiner letzten Fassung vom ${when} Uhr hat sich nichts Wesentliches geändert.`}</div>}
    <div className="v-box" style={{ margin: 0 }}>
      {a.probs.map((x) => <div key={x.key} className="v-stat" style={{ gridTemplateColumns: "minmax(0,1fr) 110px 52px" }}><span style={{ fontWeight: 600, fontSize: 14, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.label}</span><span className="tr" aria-hidden="true"><i style={{ width: `${x.p * 100}%` }} /></span><span className="vb">{pct(x.p)}</span></div>)}
      <h3 style={{ marginTop: 12 }}>Die drei wichtigsten Einflussfaktoren</h3>
      {a.faktoren.map((f, i) => <div key={i} className="v-since"><span className="t">{i + 1}</span><span>{f.text}{detail && <small style={{ display: "block", color: "var(--mu)" }}>Beleg: {f.beleg}</small>}</span></div>)}
      <h3 style={{ marginTop: 12 }}>Was dagegen spricht</h3><div>{a.gegen}</div>
      {detail && <><h3 style={{ marginTop: 12 }}>Unsicherheit</h3><div>{a.unsicher}</div><h3 style={{ marginTop: 12 }}>Nicht berücksichtigt</h3><div>{a.fehlt.join(" · ")}</div></>}
      <div className="v-src"><b>{MODELL_HINWEIS}</b> Wahrscheinlichkeiten aus dem Modell, keine Sicherheit und keine Empfehlung. Datenstand: {stand}.</div>
    </div>
  </section>);
}
