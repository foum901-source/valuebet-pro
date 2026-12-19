"use client";
import { useEffect, useRef, useState } from "react";
import { Top } from "@/components/Ui";
type Msg = { who: "du" | "bot"; text: string; sicherheit?: number | null; quelle?: string };
const cmds = [
  { c: "/tipps", i: "🎯", t: "Beste Tipps", d: "Favoriten und Value" },
  { c: "/bilanz", i: "📊", t: "Bilanz", d: "Wie gut war das Modell?" },
  { c: "/risiko", i: "⚠️", t: "Risiko", d: "Was das Modell nicht weiß" },
  { c: "/hilfe", i: "❓", t: "Hilfe", d: "Alle Befehle" },
];
export default function Chat() {
  const [txt, setTxt] = useState(""), [busy, setBusy] = useState(false), [msgs, setMsgs] = useState<Msg[]>([{ who: "bot", text: "Hi, ich bin der Tipster-Bot. Ich kenne die Spiele der nächsten Tage, die Modell-Wahrscheinlichkeiten und unsere Bilanz. Tippe auf einen Befehl oder frag mich etwas, zum Beispiel „/warum Arsenal“." }]);
  const end = useRef<HTMLDivElement>(null), ctx = useRef<{ spiel: string; d: string } | null>(null);
  useEffect(() => { const q = new URLSearchParams(location.search), sp = q.get("spiel"), d = q.get("d"), t = q.get("t"); if (sp && d) { ctx.current = { spiel: sp, d }; setMsgs([{ who: "bot", text: `Ich habe das Spiel ${t ?? ""} geladen. Frag mich zum Beispiel: Wie wahrscheinlich ist Über 2,5 Tore? Wer trifft am ehesten? Was weiß das Modell nicht?` }]); } }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);
  async function send(m: string) {
    if (!m.trim() || busy) return;
    setMsgs((x) => [...x, { who: "du", text: m }]); setTxt(""); setBusy(true);
    try { const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: m, ...(ctx.current ?? {}) }) }); const j = await r.json(); setMsgs((x) => [...x, { who: "bot", text: j.text, sicherheit: j.sicherheit, quelle: j.quelle }]); }
    catch { setMsgs((x) => [...x, { who: "bot", text: "Keine Verbindung." }]); }
    setBusy(false);
  }
  return (<>
    <Top />
    <div className="bothead"><div className="botav">🤖</div><div><b>Tipster-Bot</b><div className="mu">Antwortet nur mit den echten Daten der App</div></div></div>
    <div className="cmdgrid">{cmds.map((x) => <button key={x.c} onClick={() => send(x.c)} className="cmd"><span style={{ fontSize: 22 }}>{x.i}</span><b>{x.t}</b><span className="mu">{x.d}</span></button>)}</div>
    <div className="msgs">{msgs.map((m, i) => <div key={i} className={`bub ${m.who}`}>{m.text}{m.sicherheit != null && <div className="conf"><div className="bar"><i style={{ width: `${m.sicherheit}%` }} /></div><span>Antwortsicherheit {m.sicherheit} % · Quelle: {m.quelle || "?"} <i>(Einschätzung der KI, keine gemessene Trefferquote)</i></span></div>}</div>)}{busy && <div className="bub bot mu">Denkt nach …</div>}<div ref={end} /></div>
    <div className="composer">
      <input value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(txt)} placeholder="Frage oder /warum Arsenal" />
      <button onClick={() => send(txt)} disabled={busy}>Senden</button>
    </div>
  </>);
}
