"use client";
import { useCallback, useEffect, useState } from "react";
export default function TelegramLink() {
  const [s, setS] = useState<{ aktiv: boolean; verknuepft?: boolean; bot?: string } | null>(null), [code, setCode] = useState<{ code: string; bot: string } | null>(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const load = useCallback(() => fetch("/api/telegram-link", { cache: "no-store" }).then((r) => r.json()).then(setS).catch(() => setS({ aktiv: false })), []);
  useEffect(() => { load(); }, [load]);
  if (!s) return <div className="note">Lädt …</div>;
  if (!s.aktiv) return <div className="note">Die Verknüpfung ist gerade nicht erreichbar.</div>;
  const call = async (body: object) => { setBusy(true); setMsg(""); const r = await fetch("/api/telegram-link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null), j = await r?.json().catch(() => null); if (!r?.ok) setMsg(j?.text ?? "Das hat nicht geklappt."); else if (j?.code) setCode({ code: j.code, bot: j.bot }); else setCode(null); await load(); setBusy(false); };
  return (<div className="card"><div className="row"><b>Telegram</b><span className="mu">{s.verknuepft ? "verknüpft" : "nicht verknüpft"}</span></div>
    {s.verknuepft ? <button type="button" className="pill" disabled={busy} onClick={() => call({ off: true })} style={{ marginTop: 8 }}>Verknüpfung lösen</button>
      : code ? <div style={{ marginTop: 8 }}>Schreibe diesen Text an <b>@{code.bot}</b> in Telegram:<div style={{ fontSize: 22, fontWeight: 700, margin: "8px 0", letterSpacing: ".1em" }}>/link {code.code}</div><div className="mu">Der Code gilt 15 Minuten. Danach hier neu laden. Zugestellt wird, sobald der Zeitgeber der App läuft (siehe Hinweis unten).</div></div>
      : <button type="button" className="pill on" disabled={busy} onClick={() => call({})} style={{ marginTop: 8 }}>Code erzeugen</button>}
    {msg && <div style={{ marginTop: 8, color: "var(--bad)" }} role="alert">{msg}</div>}</div>);
}
