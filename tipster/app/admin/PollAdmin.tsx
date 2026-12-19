"use client";
import { useState } from "react";
import PollCard from "@/components/PollCard";
export default function PollAdmin() {
  const [q, setQ] = useState(""), [o, setO] = useState(["", "", "", ""]), [msg, setMsg] = useState(""), [k, setK] = useState(0), [busy, setBusy] = useState(false);
  const inp = { padding: 12, borderRadius: 12, border: "1px solid var(--bd)", background: "var(--s1)", color: "var(--tx)", fontSize: 16, width: "100%", marginBottom: 8 } as const;
  async function create() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/poll", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "create", question: q, options: o.filter((x) => x.trim()) }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (r?.ok) { setQ(""); setO(["", "", "", ""]); setMsg("Frage ist online."); setK((x) => x + 1); } else setMsg(j?.text ?? "Das hat nicht geklappt.");
    setBusy(false);
  }
  return (<>
    <h2>Frage an die Community</h2>
    <PollCard key={k} host />
    <div className="card">
      <input style={inp} placeholder="Frage (z. B. Wer wird Meister?)" value={q} maxLength={140} onChange={(e) => setQ(e.target.value)} />
      {o.map((v, i) => <input key={i} style={inp} placeholder={`Antwort ${i + 1}${i > 1 ? " (optional)" : ""}`} value={v} maxLength={40} onChange={(e) => setO(o.map((x, j) => (j === i ? e.target.value : x)))} />)}
      <button type="button" className="pill on" disabled={busy || q.trim().length < 3 || o.filter((x) => x.trim()).length < 2} onClick={create}>Frage veröffentlichen</button>
      <div className="mu" style={{ marginTop: 8 }}>{msg || "Eine neue Frage beendet die bisherige. Die Ergebnisse sehen alle erst nach ihrer eigenen Stimme."}</div>
    </div>
  </>);
}
