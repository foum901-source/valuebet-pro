"use client";
import { useEffect, useRef, useState } from "react";
import { Top } from "@/components/Ui";
type Msg = { who: "du" | "ki"; text: string };
const cmds = ["/tipps", "/bilanz", "/risiko", "/hilfe"];
export default function Chat() {
  const [pin, setPin] = useState(""), [txt, setTxt] = useState(""), [msgs, setMsgs] = useState<Msg[]>([{ who: "ki", text: "Hallo! Tippe auf einen Befehl oder stelle eine Frage. Ich antworte nur mit den Daten der App." }]), [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { try { setPin(sessionStorage.getItem("tp_pin") ?? ""); } catch {} }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);
  async function send(m: string) {
    if (!m.trim() || busy) return;
    try { sessionStorage.setItem("tp_pin", pin); } catch {}
    setMsgs((x) => [...x, { who: "du", text: m }]); setTxt(""); setBusy(true);
    try { const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin, message: m }) }); const j = await r.json(); setMsgs((x) => [...x, { who: "ki", text: j.text }]); }
    catch { setMsgs((x) => [...x, { who: "ki", text: "Keine Verbindung." }]); }
    setBusy(false);
  }
  return (<>
    <Top />
    <div className="hero"><small>Assistent</small><h1>Fragen &amp; Befehle</h1></div>
    <div className="note" style={{ marginBottom: 10 }}>Die KI nutzt nur gespeicherte Tipps, Ergebnisse und die Bilanz. Sie kennt keine Verletzungen und gibt keine Garantien.</div>
    <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="Code (APP_PIN)" style={{ width: "100%", padding: 12, borderRadius: 10, border: "1px solid #c9c2b0", marginBottom: 10, fontSize: 16 }} />
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>{cmds.map((c) => <button key={c} onClick={() => send(c)} style={{ padding: "8px 14px", borderRadius: 20, border: "1px solid #b8892b", background: "transparent", fontSize: 15 }}>{c}</button>)}</div>
    {msgs.map((m, i) => <div key={i} className="card" style={{ marginLeft: m.who === "du" ? 40 : 0, marginRight: m.who === "ki" ? 24 : 0, whiteSpace: "pre-wrap" }}><span className="mu">{m.who === "du" ? "Du" : "Assistent"}</span><div>{m.text}</div></div>)}
    {busy && <div className="note">Denkt nach …</div>}
    <div style={{ display: "flex", gap: 8, margin: "10px 0 90px" }}>
      <input value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(txt)} placeholder="Frage oder /warum Arsenal" style={{ flex: 1, padding: 12, borderRadius: 10, border: "1px solid #c9c2b0", fontSize: 16 }} />
      <button onClick={() => send(txt)} disabled={busy} style={{ padding: "0 18px", borderRadius: 10, border: 0, background: "#0b1b3a", color: "#fff", fontSize: 16 }}>Senden</button>
    </div>
    <div ref={end} />
  </>);
}
