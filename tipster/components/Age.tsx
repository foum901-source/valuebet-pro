"use client";
import { useEffect, useState } from "react";
import { ageLabel, isStale } from "@/lib/age";
/** Zeigt "<Label> HH:MM · vor N Min." Das relative Alter wird im Browser berechnet (Seiten sind zwischengespeichert). */
export default function Age({ iso, label = "Stand", maxMinutes }: { iso?: string; label?: string; maxMinutes?: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i); }, []);
  const abs = iso ? new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" }) : "unbekannt";
  const stale = now !== null && maxMinutes !== undefined && isStale(iso, maxMinutes, now);
  return <span className="mu" style={stale ? { color: "#f5a524" } : undefined}>{label} {abs} Uhr{now !== null ? ` · ${ageLabel(iso, now)}` : ""}{stale ? " · veraltet" : ""}</span>;
}
