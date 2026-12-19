"use client";
import { useCallback, useEffect, useState } from "react";
type R = { id: string; name: string; cost: number };
export default function Credits() {
  const [s, setS] = useState<{ aktiv: boolean; balance?: number; earned?: number; rewards?: R[]; hinweis?: string } | null>(null), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => fetch("/api/credits", { cache: "no-store" }).then((r) => r.json()).then(setS).catch(() => setS({ aktiv: false })), []);
  useEffect(() => { load(); }, [load]);
  if (!s?.aktiv) return null;
  const redeem = async (id: string) => { setBusy(true); setMsg(""); const r = await fetch("/api/credits", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null), j = await r?.json().catch(() => null); setMsg(r?.ok ? "Eingelöst." : j?.text ?? "Das hat nicht geklappt."); await load(); setBusy(false); };
  return (<div className="card"><div className="row"><b>Credits</b><b>{s.balance}</b></div>
    <div className="mu">Verdient mit richtigen Tipps. Nicht kaufbar, kein Geldwert, keine Auszahlung.</div>
    {s.rewards?.map((r) => <div key={r.id} className="row" style={{ marginTop: 8 }}><span>{r.name}</span><button type="button" className="pill" disabled={busy || (s.balance ?? 0) < r.cost} onClick={() => redeem(r.id)}>{r.cost} Credits</button></div>)}
    {msg && <div style={{ marginTop: 8 }} role="status">{msg}</div>}{s.hinweis && <div className="mu" style={{ marginTop: 8 }}>{s.hinweis}</div>}</div>);
}
