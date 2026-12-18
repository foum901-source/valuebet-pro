"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export type Row = { id: string; name: string; status: string; label: string; created: string; admin: boolean; me: boolean };
export default function AdminList({ rows }: { rows: Row[] }) {
  const r = useRouter(), [busy, setBusy] = useState(""), [err, setErr] = useState("");
  async function act(id: string, action: string) {
    setBusy(id); setErr("");
    const res = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }) });
    if (!res.ok) setErr((await res.json()).text ?? "Fehler");
    setBusy(""); r.refresh();
  }
  const btn = (c: string) => ({ padding: "8px 14px", borderRadius: 8, border: 0, background: c, color: "#fff", fontSize: 15, marginLeft: 8 }) as const;
  return (<>
    {err && <div className="note">{err}</div>}
    {rows.map((x) => (<div key={x.id} className="card"><div className="row"><div><b>{x.name}</b>{x.admin ? " · Admin" : ""}{x.me ? " · dieses Gerät" : ""}<div className="mu">{x.label} · {x.created} · {x.status}</div></div>
      {!x.me && <div>
        {x.status !== "freigegeben" && <button disabled={busy === x.id} onClick={() => act(x.id, "freigeben")} style={btn("#1f7a4d")}>Freigeben</button>}
        {x.status === "wartet" && <button disabled={busy === x.id} onClick={() => act(x.id, "ablehnen")} style={btn("#8a8a8a")}>Ablehnen</button>}
        {x.status === "freigegeben" && <button disabled={busy === x.id} onClick={() => act(x.id, "sperren")} style={btn("#b3261e")}>Sperren</button>}
      </div>}</div></div>))}
  </>);
}
