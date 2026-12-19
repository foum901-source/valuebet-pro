"use client";
import { useEffect, useState } from "react";
export const ACCENTS = [["gold", "Gold"], ["stadion", "Stadion"], ["ozean", "Ozean"], ["rubin", "Rubin"], ["karbon", "Karbon"]] as const;
/** Akzentfarbe nur auf diesem Gerät (localStorage "tp_accent"). Standard: Gold. */
export default function AccentPicker() {
  const [a, setA] = useState("gold");
  useEffect(() => { setA(document.documentElement.dataset.accent ?? "gold"); }, []);
  const pick = (k: string) => { setA(k); if (k === "gold") delete document.documentElement.dataset.accent; else document.documentElement.dataset.accent = k; try { localStorage.setItem("tp_accent", k); } catch { /* gilt nur für diese Sitzung */ } };
  return <div className="chips" role="group" aria-label="Akzentfarbe">{ACCENTS.map(([k, n]) => <button key={k} type="button" className={`pill${a === k ? " on" : ""}`} aria-pressed={a === k} onClick={() => pick(k)}>{n}</button>)}</div>;
}
