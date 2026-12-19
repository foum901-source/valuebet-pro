"use client";
import { useEffect, useState } from "react";
type Q = { id: string; question: string; options: string[]; offen: boolean; mine: number | null; counts?: number[]; n?: number };
/** Frage des Hosts an die Community. Zeigt nichts, wenn es keine Frage gibt. */
export default function PollCard({ host = false }: { host?: boolean }) {
  const [q, setQ] = useState<Q | null | undefined>(undefined), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const load = () => fetch("/api/poll", { cache: "no-store" }).then((r) => r.json()).then((j) => setQ(j.aktiv ? j.frage : null)).catch(() => setQ(null));
  useEffect(() => { load(); }, []);
  async function post(body: object) { setBusy(true); setErr(""); const r = await fetch("/api/poll", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null); if (!r?.ok) setErr((await r?.json().catch(() => null))?.text ?? "Das hat nicht geklappt."); await load(); setBusy(false); }
  if (!q) return null;
  const n = q.n ?? 0;
  return (
    <div className="card" style={{ marginBottom: 14 }}>
      <div className="mu" style={{ marginBottom: 6 }}>{q.offen ? "Frage vom Host" : "Frage vom Host (beendet)"}</div>
      <div className="pick" style={{ marginBottom: 10 }}>{q.question}</div>
      {q.options.map((o, i) => {
        const pc = q.counts && n ? Math.round((q.counts[i] / n) * 100) : null;
        return (<button key={i} type="button" disabled={busy || !q.offen} aria-pressed={q.mine === i} onClick={() => post({ poll: q.id, option: i })} className={`pill ${q.mine === i ? "on" : ""}`}
          style={{ display: "flex", justifyContent: "space-between", width: "100%", marginBottom: 8, textAlign: "left", whiteSpace: "normal" }}><span>{o}</span>{pc !== null && <b>{pc} %</b>}</button>);
      })}
      <div className="mu">{q.counts ? `${n} ${n === 1 ? "Stimme" : "Stimmen"}${n < 10 ? " (noch zu wenige für eine Aussage)" : ""}.` : "Die Ergebnisse siehst du nach deiner Stimme."}</div>
      {err && <div className="mu" style={{ color: "var(--bad)", marginTop: 6 }}>{err}</div>}
      {host && q.offen && <button type="button" disabled={busy} onClick={() => post({ action: "close", poll: q.id })} className="pill" style={{ marginTop: 10 }}>Frage beenden</button>}
    </div>
  );
}
