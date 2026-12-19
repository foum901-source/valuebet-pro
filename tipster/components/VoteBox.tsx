"use client";
import { useEffect, useState } from "react";
type S = { aktiv: boolean; offen?: boolean; mine?: string | null; H?: number; D?: number; A?: number; n?: number; host?: string | null };
const L = { H: "Heim", D: "Remis", A: "Auswärts" } as const;
/** Community vs. Modell. Modellwerte kommen als Prozent-Zahlen von der Spielseite. */
export default function VoteBox({ fixture, home, away, model }: { fixture: string; home: string; away: string; model?: { H: number; D: number; A: number } }) {
  const [s, setS] = useState<S | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const load = () => fetch(`/api/vote?f=${encodeURIComponent(fixture)}`, { cache: "no-store" }).then((r) => r.json()).then(setS).catch(() => setS({ aktiv: false }));
  useEffect(() => { load(); }, [fixture]);
  async function vote(pick: "H" | "D" | "A") {
    setBusy(true); setErr("");
    const r = await fetch("/api/vote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ f: fixture, pick }) }).catch(() => null);
    if (!r?.ok) setErr((await r?.json().catch(() => null))?.text ?? "Das hat nicht geklappt.");
    await load(); setBusy(false);
  }
  if (!s) return <div className="note">Lade Abstimmung…</div>;
  if (!s.aktiv) return <div className="note">Die Community-Abstimmung ist noch nicht freigeschaltet.</div>;
  const n = s.n ?? 0, pc = (k: "H" | "D" | "A") => (n ? Math.round(((s[k] ?? 0) / n) * 100) : 0), show = s.n !== undefined;
  const label = (k: "H" | "D" | "A") => (k === "H" ? home : k === "A" ? away : "Remis");
  return (
    <div className="card">
      <div className="mu" style={{ marginBottom: 8 }}>{s.offen ? "Wer gewinnt? Du kannst bis zum Anstoss ändern." : "Abstimmung beendet."}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {(["H", "D", "A"] as const).map((k) => (
          <button key={k} type="button" disabled={busy || !s.offen} aria-pressed={s.mine === k} onClick={() => vote(k)}
            className={`pill ${s.mine === k ? "on" : ""}`} style={{ textAlign: "center", padding: "10px 6px", whiteSpace: "normal" }}>{label(k)}</button>
        ))}
      </div>
      {err && <div className="mu" style={{ marginTop: 8, color: "var(--bad)" }}>{err}</div>}
      {show ? <div style={{ marginTop: 12 }}>
        {(["H", "D", "A"] as const).map((k) => (
          <div key={k} className="pr"><span>{L[k]}{s.host === k ? " · Host-Tipp" : ""}</span><div className="bar"><i style={{ width: `${pc(k)}%` }} /></div><b>{pc(k)} %</b></div>
        ))}
        <div className="mu" style={{ marginTop: 6 }}>{n} {n === 1 ? "Stimme" : "Stimmen"}{n < 10 ? " (noch zu wenige für eine Aussage)" : ""}.{model ? ` Modell: Heim ${model.H} %, Remis ${model.D} %, Auswärts ${model.A} %.` : ""}</div>
      </div> : <div className="mu" style={{ marginTop: 10 }}>Die Stimmen der anderen siehst du nach deiner Abstimmung.</div>}
    </div>
  );
}
