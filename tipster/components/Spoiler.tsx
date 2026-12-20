"use client";
import { useEffect, useState } from "react";
const KEY = "tp_spoiler";
/** Nur sichtbar, wenn der Spoiler-Schutz an ist: zeigt die Stände dieser Ansicht. Beim Wechsel der Seite gilt der Schutz wieder (siehe Shell). */
export function SpoilerReveal() {
  return <button type="button" className="sp-btn" onClick={() => { document.documentElement.dataset.reveal = "1"; }}>Stände zeigen</button>;
}
/** Spoiler-frei: Spielstände werden unscharf dargestellt (nur auf diesem Gerät gespeichert). */
export default function SpoilerToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => { try { const v = localStorage.getItem(KEY) === "1"; setOn(v); document.documentElement.dataset.spoiler = v ? "1" : "0"; } catch { /* Speicher gesperrt */ } }, []);
  return <button type="button" aria-pressed={on} className={`pill ${on ? "on" : ""}`} onClick={() => { const v = !on; setOn(v); document.documentElement.dataset.spoiler = v ? "1" : "0"; try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* egal */ } }}>Spoiler-frei</button>;
}
