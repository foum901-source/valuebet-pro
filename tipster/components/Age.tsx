"use client";
import { useEffect, useState } from "react";
import { useTz } from "@/components/LocalTime";
import { ageLabel, isStale } from "@/lib/age";
/** Zeigt "<Label> HH:MM · vor N Min." Das relative Alter wird im Browser berechnet (Seiten sind zwischengespeichert). */
export default function Age({ iso, label = "Stand", maxMinutes }: { iso?: string; label?: string; maxMinutes?: number }) {
  const [now, setNow] = useState<number | null>(null), tz = useTz();
  useEffect(() => { setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i); }, []);
  const ok = !!iso && Number.isFinite(Date.parse(iso)), abs = ok ? new Date(iso!).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: tz }) : "";
  const stale = now !== null && maxMinutes !== undefined && isStale(iso, maxMinutes, now);
  return <span className="mu" style={stale ? { color: "var(--warn)", fontWeight: 600 } : undefined}>{[label, ok ? `${abs} Uhr` : "Zeit unbekannt"].filter(Boolean).join(" ")}{now !== null ? ` · ${ageLabel(iso, now)}` : ""}{stale ? " · veraltet" : ""}</span>;
}
