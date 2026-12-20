"use client";
import { useEffect, useState } from "react";
import { BRAND } from "@/lib/brand";
const box = { padding: 12, borderRadius: 12, border: "1px solid var(--bd)", background: "var(--s1)", color: "var(--tx)", fontSize: 16, width: "100%", minHeight: 48, marginBottom: 10 } as const;
export default function Zugang() {
  const [st, setSt] = useState("laden"), [name, setName] = useState(""), [msg, setMsg] = useState("");
  async function check() { try { const j = await (await fetch("/api/zugang/status", { cache: "no-store" })).json(); setSt(j.status); if (j.status === "freigegeben") location.href = "/"; if (j.status === "fehler") setMsg(j.text ?? ""); } catch { setMsg("Keine Verbindung."); } }
  useEffect(() => { check(); const t = setInterval(check, 4000); return () => clearInterval(t); }, []);
  async function senden() {
    setMsg(""); const r = await fetch("/api/zugang", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    if (!r.ok) setMsg((await r.json()).text ?? "Fehler"); else check();
  }
  return (<div style={{ maxWidth: 420, margin: "60px auto", padding: 16 }}>
    <div className="hero"><small>{BRAND.name}</small><h1>Privater Zugang</h1></div>
    {st === "wartet" && <div className="note">Deine Anfrage ist raus. Sobald der Admin dein Gerät freigibt, geht es hier automatisch weiter. Du musst nichts weiter tun.</div>}
    {st === "abgelehnt" && <div className="note">Der Zugang wurde abgelehnt.</div>}
    {st === "gesperrt" && <div className="note">Dieses Gerät wurde gesperrt.</div>}
    {st === "abgelaufen" && <div className="note" style={{ marginBottom: 12 }}>Dein Zugang ist abgelaufen. Frage ihn unten einfach neu an.</div>}
    {(st === "keine" || st === "fehler" || st === "abgelaufen") && <>
      <div className="note" style={{ marginBottom: 12 }}>Diese App ist privat. Gib deinen Namen ein, der Admin bekommt eine Anfrage und gibt dein Gerät frei. Danach bleibt es angemeldet.</div>
      <label htmlFor="zn" className="mu" style={{ display: "block", marginBottom: 6 }}>Dein Name</label>
      <input id="zn" value={name} onChange={(e) => setName(e.target.value)} placeholder="Zum Beispiel Noah iPad" autoComplete="name" maxLength={40} style={box} />
      <button type="button" className="btn" onClick={senden} disabled={!name.trim()} style={{ width: "100%" }}>Zugang anfragen</button>
    </>}
    {msg && <div className="note" style={{ marginTop: 10 }}>{msg}</div>}
  </div>);
}
