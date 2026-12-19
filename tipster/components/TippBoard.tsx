"use client";
import { useCallback, useEffect, useState } from "react";
type Me = { nick: string | null; points: number; tips: number; correct: number; level: number; from: number; to: number; tier: string; dayStreak: number; pending: number };
type R = { rang: number; nick: string; points: number; tips: number; correct: number; mine: boolean; tier: string };
const P = [["heute", "Heute"], ["woche", "Woche"], ["gesamt", "Gesamt"]] as const;
export default function TippBoard() {
  const [p, setP] = useState<"heute" | "woche" | "gesamt">("woche"), [d, setD] = useState<{ aktiv: boolean; rows?: R[]; me?: Me } | null>(null), [nick, setNick] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => fetch(`/api/rangliste?p=${p}`, { cache: "no-store" }).then((r) => r.json()).then(setD).catch(() => setD({ aktiv: false })), [p]);
  useEffect(() => { load(); }, [load]);
  async function save() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/profil", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nick }) }).catch(() => null), j = await r?.json().catch(() => null);
    if (!r?.ok) setMsg(j?.text ?? "Das hat nicht geklappt."); else await load();
    setBusy(false);
  }
  if (!d) return <div className="note">Lädt …</div>;
  if (!d.aktiv || !d.me) return <div className="note">Das Tippspiel ist gerade nicht erreichbar.</div>;
  const me = d.me, pct = Math.max(0, Math.min(100, ((me.points - me.from) / Math.max(1, me.to - me.from)) * 100));
  return (<>
    {!me.nick ? <div className="card"><b>Wähle deinen Namen</b><div className="mu" style={{ margin: "4px 0 8px" }}>So erscheinst du in Rangliste, Tipps und Kommentaren. 2 bis 20 Zeichen, später nicht änderbar durch dich allein.</div>
      <div style={{ display: "flex", gap: 8 }}><input value={nick} maxLength={20} onChange={(e) => { setNick(e.target.value); setMsg(""); }} placeholder="Dein Name" aria-label="Name" style={{ flex: 1, padding: 10, borderRadius: 12, border: "1px solid var(--bd)", background: "var(--s1)", color: "var(--tx)", fontSize: 16 }} /><button type="button" className="pill on" disabled={busy} onClick={save}>Speichern</button></div>
      {msg && <div style={{ marginTop: 8, color: "var(--bad)" }} role="alert">{msg}</div>}</div>
    : <div className="card"><div className="row"><b>{me.nick}</b><span className="mu">Level {me.level} · {me.tier}</span></div>
      <div className="bar" aria-label="Fortschritt zum nächsten Level"><i style={{ width: `${pct}%` }} /></div>
      <div className="row mu" style={{ marginTop: 6 }}><span>{me.points} Punkte</span><span>nächstes Level bei {me.to}</span></div>
      <div className="row mu"><span>{me.correct} von {me.tips} Tipps richtig</span><span>{me.dayStreak} {me.dayStreak === 1 ? "Tag" : "Tage"} in Folge getippt</span></div>
      {me.pending > 0 && <div className="mu">{me.pending} Tipp(s) warten auf Auswertung.</div>}</div>}
    <div className="scroll">{P.map(([k, l]) => <button key={k} type="button" className={`pill ${p === k ? "on" : ""}`} onClick={() => setP(k)}>{l}</button>)}</div>
    {d.rows?.length ? d.rows.map((r) => <div key={r.nick} className="card row" style={r.mine ? { borderColor: "var(--gold)" } : undefined}><span><b>{r.rang}.</b> {r.nick}{r.mine ? " (du)" : ""} <span className="mu">· {r.tier}</span></span><span><b>{r.points}</b> <span className="mu">Pkt · {r.correct}/{r.tips}</span></span></div>) : <div className="note">In diesem Zeitraum gibt es noch keine ausgewerteten Tipps. Tippe bei einem Spiel, nach Abpfiff und der Auswertung (nachts) erscheinen die Punkte hier.</div>}
    <div className="note" style={{ marginTop: 14 }}><b>Regeln:</b> Nur Punkte, kein Geld und keine Einsätze. Punkte kann man nicht kaufen. Pro richtigem Tipp gibt es 10 bis 60 Punkte (je unwahrscheinlicher laut Modell, desto mehr). Ab 3 richtigen in Folge x1,2, ab 5 x1,5. Getippt wird bis Anpfiff. Ausgewertet wird mit dem Endstand nach der nächtlichen Auswertung.</div>
  </>);
}
