"use client";
import { useEffect, useRef, useState } from "react";
import Link from "@/components/Link";
import { dayHint, snapOf, useActions } from "@/components/useTrack";
import { toast, useViewer } from "@/components/Viewer";
import { useDialog } from "@/components/useDialog";
import type { Ev } from "@/lib/sport";
export type Pick = "H" | "D" | "A";
export const pickLabel = (p: Pick, a: string, b: string) => (p === "H" ? `Sieg ${a}` : p === "A" ? `Sieg ${b}` : "Unentschieden");
/** Wer hier einen Tipp abgeben kann: vor Beginn, mit zwei Teilnehmern, Demo-Events (bleiben lokal) oder echte Spiele mit auswertbaren Modellwerten. */
export const canTip = (e: Ev) => e.state === "pre" && !e.solo && (e.demo || (e.tipp ?? e.sport === "fussball"));
/** Schnelltipp (V6.2): höchstens zwei bewusste Berührungen. 1. Tipp-Knopf am Event, 2. Ausgang wählen: gespeichert. Kein drittes „Bestätigen“.
 *  Glocke und Stern bleiben davon unberührt. Gäste der Vorschau sehen den Weg zur Freigabe, Demo-Tipps bleiben auf dem Gerät. */
export default function QuickTip({ e, onClose, onSaved }: { e: Ev; onClose: () => void; onSaved?: (id: string) => void }) {
  const { guest } = useViewer(), { tipp, track } = useActions(), [busy, setBusy] = useState<Pick | null>(null), [msg, setMsg] = useState(""), box = useRef<HTMLDivElement>(null);
  useDialog(true, box, onClose);
  useEffect(() => { setMsg(""); }, [e.id]);
  const cur = track?.[e.id]?.tipp ?? null, blocked = guest && !e.demo;
  const save = async (k: Pick) => {
    const label = pickLabel(k, e.a.name, e.b.name);
    if (e.demo) { tipp(snapOf(e), label); toast("Demo-Tipp gespeichert. Er zählt für keine Rangliste."); onClose(); return; }
    setBusy(k); setMsg("");
    try {
      const r = await fetch("/api/tipp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ f: e.id, pick: k, d: dayHint(e.kickoff) }) }), j = await r.json().catch(() => ({}));
      if (!r.ok) setMsg(j?.text ?? "Der Tipp konnte nicht gespeichert werden.");
      else { tipp(snapOf(e), label); onSaved?.(e.id); toast(`Tipp gespeichert: ${label}. Änderbar bis zum Beginn.`); onClose(); }
    } catch { setMsg("Keine Verbindung. Der Tipp wurde nicht gespeichert."); }
    setBusy(null);
  };
  return (<div className="v-dlgbg" onClick={onClose}>
    <div ref={box} className="v-dlg" role="dialog" aria-modal="true" aria-labelledby="qt-h" data-dialog="tipp" onClick={(ev) => ev.stopPropagation()}>
      <h2 id="qt-h">Tipp: {e.a.name} gegen {e.b.name}</h2>
      {blocked ? <p>Tipps zählen für die Rangliste und brauchen ein freigegebenes Gerät. Merken mit Glocke und Stern geht ohne. <Link href="/zugang" style={{ fontWeight: 600 }}>Zugang anfragen</Link></p> : <>
        <p className="mu">Ein Tipp auf einen Ausgang speichert ihn sofort. Nur Punkte, kein Geld.{cur ? ` Bisher: ${cur}.` : ""}</p>
        <div className="v-qt" role="group" aria-label="Ausgang wählen">{(["H", "D", "A"] as const).map((k) => { const l = pickLabel(k, e.a.name, e.b.name); return <button key={k} type="button" className={`btn${cur === l ? "" : " ghost"}`} aria-pressed={cur === l} disabled={!!busy} onClick={() => save(k)} data-pick={k}>{busy === k ? "Speichert …" : l}</button>; })}</div></>}
      {msg && <div role="alert" style={{ color: "var(--bad)", marginTop: 8, fontWeight: 600 }}>{msg}</div>}
      <div className="act"><button type="button" className="btn ghost" onClick={onClose}>Abbrechen</button></div>
    </div></div>);
}
