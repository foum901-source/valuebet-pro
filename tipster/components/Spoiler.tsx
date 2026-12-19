"use client";
import { useEffect, useState } from "react";
const KEY = "tp_spoiler";
/** Spoiler-frei: Spielstände werden unscharf dargestellt (nur auf diesem Gerät gespeichert). */
export default function SpoilerToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => { try { const v = localStorage.getItem(KEY) === "1"; setOn(v); document.documentElement.dataset.spoiler = v ? "1" : "0"; } catch { /* Speicher gesperrt */ } }, []);
  return <button type="button" aria-pressed={on} className={`pill ${on ? "on" : ""}`} onClick={() => { const v = !on; setOn(v); document.documentElement.dataset.spoiler = v ? "1" : "0"; try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* egal */ } }}>Spoiler-frei</button>;
}
