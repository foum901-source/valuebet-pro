"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SIcon } from "@/components/SportIcon";
import { useDialog } from "@/components/useDialog";
import { extTarget, type ExtTarget } from "@/lib/extern";
/** Verweis auf eine fremde Webseite. In der Seite steht bewusst kein Link mit fremder Adresse, sondern ein Knopf:
 *  Erst der Bestätigungsdialog (ExtGate) enthält den echten Link. Ohne JavaScript passiert nichts, die App wird also nie unbestätigt verlassen.
 *  name nur übergeben, wenn er aus der eigenen Quellenliste stammt. Titel aus dem Netz (zum Beispiel Fundstellen der Websuche) gehören nicht hinein: Sie könnten eine falsche Herkunft vortäuschen. */
export function ExtButton({ url, name, className = "btn ghost", label, children }: { url: string; name?: string; className?: string; label?: string; children: ReactNode }) {
  return <button type="button" className={className} data-ext="1" aria-haspopup="dialog" aria-label={label} onClick={() => window.dispatchEvent(new CustomEvent("v-ext", { detail: { url, name } }))}>{children}<SIcon n="extern" size={18} /></button>;
}
/** Bestätigung vor jeder fremden Webseite. Zeigt, wohin es geht. Öffnet nur https-Adressen und nur nach ausdrücklichem Tipp auf "Seite öffnen". */
export default function ExtGate() {
  const [t, setT] = useState<ExtTarget | null>(null), box = useRef<HTMLDivElement>(null);
  useEffect(() => { const on = (e: Event) => { const d = (e as CustomEvent).detail as { url?: unknown; name?: unknown } | undefined; setT(extTarget(d?.url, d?.name)); }; window.addEventListener("v-ext", on); return () => window.removeEventListener("v-ext", on); }, []);
  useDialog(!!t, box, () => setT(null));
  if (!t) return null;
  return (<><div className="v-dlgbg" onClick={() => setT(null)} />
    <div ref={box} className="v-dlg" role="dialog" aria-modal="true" aria-labelledby="v-ext-h" data-dialog="extern">
      <h2 id="v-ext-h">Du verlässt die App</h2>
      <p>Du öffnest eine fremde Seite{t.name ? <> ({t.name})</> : null}. Sie gehört nicht zu uns und öffnet sich in einem neuen Fenster. Dort gelten die Regeln und der Datenschutz des Anbieters.</p>
      <div className="v-extaddr"><SIcon n="extern" size={18} /><span><small>Adresse</small>{t.host}</span></div>
      <div className="act"><button type="button" className="btn ghost" data-autofocus onClick={() => setT(null)}>In der App bleiben</button>
        <a className="btn" href={t.url} target="_blank" rel="noopener noreferrer" data-ext-go="1" onClick={() => setTimeout(() => setT(null), 0)}>Seite öffnen</a></div>
    </div></>);
}
