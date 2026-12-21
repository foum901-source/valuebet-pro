"use client";
import { useEffect, useRef, useState } from "react";
import AnalyseNav from "@/components/AnalyseNav";
import { Top } from "@/components/Ui";
import { Mark, SIcon, type IconName } from "@/components/SportIcon";
import { ExtButton } from "@/components/Ext";
type Msg = { who: "du" | "bot"; text: string; sicherheit?: number | null; quelle?: string; modus?: "web" | "app" | "app_fallback"; belege?: { url: string; title: string }[] };
const cmds: { c: string; i: IconName; t: string; d: string }[] = [
  { c: "/tipps", i: "tipps", t: "Beste Tipps", d: "Favoriten des Modells" },
  { c: "/bilanz", i: "analysen", t: "Bilanz", d: "Wie gut war das Modell?" },
  { c: "/risiko", i: "info", t: "Risiko", d: "Was das Modell nicht weiß" },
  { c: "/hilfe", i: "menu", t: "Hilfe", d: "Alle Befehle" },
];
// Gemessen, nicht geschätzt: ob die Websuche für diese Antwort wirklich lief.
const MODUS = { web: "Websuche verwendet", app: "Ohne Websuche: App-Daten und Modellwissen", app_fallback: "Websuche nicht erreichbar: nur App-Daten" } as const;
export default function Chat() {
  const [txt, setTxt] = useState(""), [busy, setBusy] = useState(false), [msgs, setMsgs] = useState<Msg[]>([{ who: "bot", text: "Hi, ich bin der Assistent. Ich kenne die Spiele der nächsten Tage, die Modell-Wahrscheinlichkeiten und unsere Bilanz. Tippe auf einen Befehl oder frag mich etwas, zum Beispiel „/warum Arsenal“." }]);
  const end = useRef<HTMLDivElement>(null), ctx = useRef<{ spiel: string; d: string } | null>(null);
  useEffect(() => { const q = new URLSearchParams(location.search), sp = q.get("spiel"), d = q.get("d"), t = q.get("t"); if (sp && d) { ctx.current = { spiel: sp, d }; setMsgs([{ who: "bot", text: `Ich habe das Spiel ${t ?? ""} geladen. Frag mich zum Beispiel: Wie wahrscheinlich ist Über 2,5 Tore? Wer trifft am ehesten? Was weiß das Modell nicht?` }]); } }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);
  async function send(m: string) {
    if (!m.trim() || busy) return;
    setMsgs((x) => [...x, { who: "du", text: m }]); setTxt(""); setBusy(true);
    try { const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: m, ...(ctx.current ?? {}) }) }); const j = await r.json(); setMsgs((x) => [...x, { who: "bot", text: String(j.text ?? "Keine Antwort erhalten."), sicherheit: j.sicherheit, quelle: j.quelle, modus: j.modus in MODUS ? j.modus : undefined, belege: Array.isArray(j.belege) ? j.belege.filter((b: { url?: unknown; title?: unknown }, i: number, arr: { url?: unknown }[]) => typeof b?.url === "string" && b.url.startsWith("https://") && typeof b.title === "string" && arr.findIndex((x) => x?.url === b.url) === i).slice(0, 5) : [] }]); }
    catch { setMsgs((x) => [...x, { who: "bot", text: "Keine Verbindung." }]); }
    setBusy(false);
  }
  return (<>
    <Top refresh="off" /><AnalyseNav cur="mehr" />
    <div className="bothead"><div className="botav"><Mark /></div><div><b>Assistent</b><div className="mu">Antwortet aus App-Daten und bei Bedarf mit Websuche. Unter jeder Antwort steht, ob wirklich gesucht wurde.</div></div></div>
    <div className="cmdgrid">{cmds.map((x) => <button key={x.c} onClick={() => send(x.c)} className="cmd"><SIcon n={x.i} size={22} /><b>{x.t}</b><span className="mu">{x.d}</span></button>)}</div>
    <div className="msgs">{msgs.map((m, i) => <div key={i} className={`bub ${m.who}`}>{m.text}{m.sicherheit != null && <div className="conf"><span>Selbsteinschätzung der KI, keine gemessene Trefferquote: {m.sicherheit} von 100. {m.quelle ? `Quelle laut KI: ${m.quelle}.` : "Die KI nennt keine Quelle."}</span></div>}
      {m.modus && <div className="v-src" style={{ marginTop: 6 }}>{MODUS[m.modus]}{m.belege && m.belege.length > 0 && <>{" · Fundstellen: "}{m.belege.map((b, k) => <span key={b.url}>{k > 0 && ", "}<ExtButton url={b.url} className="v-extinline" label={`${b.title}: fremde Seite, öffnet erst nach Bestätigung`}>{b.title}</ExtButton></span>)}</>}</div>}</div>)}{busy && <div className="bub bot mu">Denkt nach …</div>}<div ref={end} /></div>
    <div className="composer">
      <input value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(txt)} placeholder="Frage oder /warum Arsenal" aria-label="Frage an den Assistenten" maxLength={500} />
      <button onClick={() => send(txt)} disabled={busy}>Senden</button>
    </div>
  </>);
}
