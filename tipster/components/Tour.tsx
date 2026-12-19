"use client";
import { useEffect, useState } from "react";
const KEY = "tp_tour_done";
const STEPS = [
  { t: "Willkommen", x: "ValueBet Pro zeigt dir, wie wahrscheinlich ein Ausgang laut Modell ist. Das ist Information, keine Wettempfehlung." },
  { t: "Spiele finden", x: "Oben suchst du nach Team oder Liga. Mit dem Stern merkst du dir Spiele, die Glocke erinnert dich per Telegram." },
  { t: "Ehrlich bleiben", x: "Jede Zahl zeigt Alter und Quelle. Fehlt etwas, steht es da, statt dass etwas erfunden wird. Die Bilanz zeigt, wie gut das Modell wirklich war." },
  { t: "Mitmachen", x: "Im Tippspiel sammelst du Punkte ohne Geldwert, kommentierst Spiele und stimmst ab. Beleidigungen und Links sind nicht erlaubt." },
];
/** Einführung beim ersten Start, jederzeit mit Überspringen beendbar. Wird nur einmal pro Gerät gezeigt. */
export default function Tour() {
  const [i, setI] = useState<number | null>(null);
  useEffect(() => { try { if (!localStorage.getItem(KEY)) setI(0); } catch { /* ohne Speicher keine Tour */ } }, []);
  if (i === null) return null;
  const done = () => { try { localStorage.setItem(KEY, "1"); } catch { /* egal */ } setI(null); };
  const s = STEPS[i], last = i === STEPS.length - 1;
  return (<div role="dialog" aria-modal="true" aria-label="Einführung" style={{ position: "fixed", inset: 0, zIndex: 90, background: "rgba(0,0,0,.6)", display: "flex", alignItems: "flex-end", justifyContent: "center", padding: 12 }}>
    <div className="card" style={{ width: "100%", maxWidth: 520, marginBottom: 70 }}>
      <div className="mu">{i + 1} von {STEPS.length}</div><h2 style={{ margin: "4px 0 6px" }}>{s.t}</h2><p style={{ margin: 0 }}>{s.x}</p>
      <div style={{ display: "flex", gap: 8, marginTop: 14, justifyContent: "space-between" }}>
        <button type="button" className="pill" onClick={done}>Überspringen</button>
        <button type="button" className="pill on" onClick={() => (last ? done() : setI(i + 1))}>{last ? "Los geht's" : "Weiter"}</button></div></div></div>);
}
