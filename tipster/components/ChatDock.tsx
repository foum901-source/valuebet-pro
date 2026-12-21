"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
type Msg = { who: "du" | "bot"; text: string; quelle?: string };
const MAX = 400;
/** Schwebender Tipster-Bot unten links. Nutzt dieselbe Schnittstelle wie die Chat-Seite (App-Daten, optional Websuche). */
export default function ChatDock() {
  const path = usePathname(), [open, setOpen] = useState(false), [txt, setTxt] = useState(""), [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ who: "bot", text: "Frag mich zu den Spielen der nächsten Tage. Ich nutze App-Daten und bei Bedarf die Websuche. Modellwerte sind Schätzungen. Keine Wettempfehlung." }]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, open]);
  if (path.startsWith("/chat") || path.startsWith("/zugang") || path.startsWith("/rechtliches")) return null;
  async function send() {
    const m = txt.trim().slice(0, MAX);
    if (!m || busy) return;
    setMsgs((x) => [...x, { who: "du", text: m }]); setTxt(""); setBusy(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: m }), signal: AbortSignal.timeout(65000) });
      const j = await r.json().catch(() => null);
      setMsgs((x) => [...x, { who: "bot", text: typeof j?.text === "string" ? j.text : "Gerade keine Antwort möglich.", quelle: typeof j?.quelle === "string" ? j.quelle : undefined }]);
    } catch { setMsgs((x) => [...x, { who: "bot", text: "Keine Verbindung." }]); }
    setBusy(false);
  }
  return (<>
    {open && <div className="dock" role="dialog" aria-label="ValueBet-Assistent">
      <div className="dockh"><b>ValueBet-Assistent</b><button type="button" aria-label="Chat schließen" onClick={() => setOpen(false)}>×</button></div>
      <div className="dockm">{msgs.map((m, i) => <div key={i} className={`bub ${m.who}`}>{m.text}{m.quelle && <div className="mu">Quellenangabe der KI · {m.quelle}</div>}</div>)}{busy && <div className="bub bot">…</div>}<div ref={end} /></div>
      <div className="dockc"><input value={txt} maxLength={MAX} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Frage stellen" aria-label="Frage an den Tipster-Bot" /><button type="button" onClick={send} disabled={busy}>Senden</button></div>
    </div>}
    <button type="button" className="dockb" aria-expanded={open} aria-label={open ? "Chat schließen" : "ValueBet-Assistent öffnen"} onClick={() => setOpen((o) => !o)}>{open ? "×" : "💬"}</button>
  </>);
}
