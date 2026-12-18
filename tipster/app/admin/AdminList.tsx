"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export type Row = { id: string; name: string; status: string; label: string; created: string; admin: boolean; me: boolean; until: string };
export default function AdminList({ rows }: { rows: Row[] }) {
  const r = useRouter(), [days, setDays] = useState("30"), [busy, setBusy] = useState(""), [err, setErr] = useState("");
  async function act(id: string, action: string) {
    const d = Number(days);
    setBusy(id); setErr("");
    const res = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action, days: d }) });
    if (!res.ok) setErr((await res.json()).text ?? "Fehler");
    setBusy(""); r.refresh();
  }
  const btn = (c: string) => ({ padding: "8px 14px", borderRadius: 8, border: 0, background: c, color: "#fff", fontSize: 15, marginLeft: 8 }) as const;
  return (<>
    {err && <div className="note">{err}</div>}
    <div className="card"><span className="mu">Dauer für neue Freigaben: </span><select value={days} onChange={(e) => setDays(e.target.value)} style={{ fontSize: 16, padding: 6 }}><option value="7">1 Woche</option><option value="30">1 Monat</option><option value="90">3 Monate</option><option value="365">1 Jahr</option><option value="0">unbegrenzt</option></select></div>
    {rows.map((x) => (<div key={x.id} className="card"><div className="row"><div><b>{x.name}</b>{x.admin ? " · Admin" : ""}{x.me ? " · dieses Gerät" : ""}<div className="mu">{x.label} · {x.created} · {x.status}{x.until ? " · " + x.until : ""}</div></div>
      {!x.me && <div>
        <button disabled={busy === x.id} onClick={() => act(x.id, "freigeben")} style={btn("#1f7a4d")}>{x.status === "freigegeben" ? "Verlängern" : "Freigeben"}</button>
        {x.status === "wartet" && <button disabled={busy === x.id} onClick={() => act(x.id, "ablehnen")} style={btn("#8a8a8a")}>Ablehnen</button>}
        {x.status === "freigegeben" && <button disabled={busy === x.id} onClick={() => act(x.id, "sperren")} style={btn("#b3261e")}>Sperren</button>}
      </div>}</div></div>))}
  </>);
}
