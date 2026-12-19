"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
type Msg = { who: "du" | "bot"; text: string };
const MAX = 400;
/** Schwebender Tipster-Bot unten links. Nutzt dieselbe Schnittstelle wie die Chat-Seite (Antworten nur aus den Daten der App). */
export default function ChatDock() {
  const path = usePathname(), [open, setOpen] = useState(false), [txt, setTxt] = useState(""), [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ who: "bot", text: "Frag mich zu den Spielen der nächsten Tage. Ich antworte nur mit den Daten der App (Modell-Wahrscheinlichkeiten, keine Sicherheit). Das ist keine Wettempfehlung." }]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, open]);
  if (path.startsWith("/chat") || path.startsWith("/zugang") || path.startsWith("/rechtliches")) return null;
  async function send() {
    const m = txt.trim().slice(0, MAX);
    if (!m || busy) return;
    setMsgs((x) => [...x, { who: "du", text: m }]); setTxt(""); setBusy(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: m }), signal: AbortSignal.timeout(30000) });
      const j = await r.json().catch(() => null);
      setMsgs((x) => [...x, { who: "bot", text: typeof j?.text === "string" ? j.text : "Gerade keine Antwort möglich." }]);
    } catch { setMsgs((x) => [...x, { who: "bot", text: "Keine Verbindung." }]); }
    setBusy(false);
  }
  return (<>
    {open && <div className="dock" role="dialog" aria-label="Tipster-Bot">
      <div className="dockh"><b>Tipster-Bot</b><button type="button" aria-label="Chat schließen" onClick={() => setOpen(false)}>×</button></div>
      <div className="dockm">{msgs.map((m, i) => <div key={i} className={`bub ${m.who}`}>{m.text}</div>)}{busy && <div className="bub bot">…</div>}<div ref={end} /></div>
      <div className="dockc"><input value={txt} maxLength={MAX} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Frage stellen" aria-label="Frage an den Tipster-Bot" /><button type="button" onClick={send} disabled={busy}>Senden</button></div>
    </div>}
    <button type="button" className="dockb" aria-expanded={open} aria-label={open ? "Chat schließen" : "Tipster-Bot öffnen"} onClick={() => setOpen((o) => !o)}>{open ? "×" : "💬"}</button>
  </>);
}
