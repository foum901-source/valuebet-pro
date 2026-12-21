"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SIcon } from "@/components/SportIcon";
import { inLastHour, nextAuto, updatedLabel, type RefreshMode } from "@/lib/refresh";
const KEY = "tp_auto_refresh";
function used(now: number): number[] { try { return inLastHour(JSON.parse(sessionStorage.getItem(KEY) || "[]"), now); } catch { return []; } }
function count(now: number) { try { sessionStorage.setItem(KEY, JSON.stringify([...used(now), now])); } catch { /* ohne Speicher zählt nur die Regel pro Seite */ } }
/** Knopf oben rechts: zeigt, wann die Daten dieser Ansicht zuletzt geholt wurden, und holt sie auf Tipp neu.
 *  at = Zeitpunkt der Daten (vom Server). Ohne at gilt der Zeitpunkt, an dem die Ansicht geladen oder zuletzt aktualisiert wurde.
 *  Selbsttätig nur nach lib/refresh.ts: abhängig vom Live-Stand (mode), nur bei sichtbarem Tab und mit Obergrenze pro Stunde. */
export default function Refresh({ at, mode = "normal" }: { at?: string; mode?: RefreshMode }) {
  const router = useRouter(), [pending, start] = useTransition(), [now, setNow] = useState<number | null>(null), [loaded, setLoaded] = useState<number | null>(null), was = useRef(false);
  const serverMs = at ? Date.parse(at) : NaN, shown = Number.isFinite(serverMs) ? serverMs : loaded ?? NaN;
  useEffect(() => { const n = Date.now(); setNow(n); setLoaded(n); const i = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(i); }, []);
  // Ende einer Aktualisierung: neuer Zeitpunkt für Seiten ohne Datenzeit.
  useEffect(() => { if (was.current && !pending) { const n = Date.now(); setLoaded(n); setNow(n); } was.current = pending; }, [pending]);
  // Ohne Verbindung nicht neu laden: Die Seite bliebe sonst ohne Antwort hängen oder zeigte einen Fehler; die letzten Daten bleiben stehen.
  const [offline, setOffline] = useState(false);
  useEffect(() => { const u = () => setOffline(!navigator.onLine); u(); addEventListener("online", u); addEventListener("offline", u); return () => { removeEventListener("online", u); removeEventListener("offline", u); }; }, []);
  const go = useCallback(() => { if (!navigator.onLine) { setOffline(true); return; } start(() => router.refresh()); }, [router]);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const plan = () => {
      clearTimeout(t); const n = Date.now();
      const ms = navigator.onLine ? nextAuto({ mode, hidden: document.hidden, lastMs: shown, nowMs: n, usedThisHour: used(n).length }) : null;
      if (ms !== null) t = setTimeout(() => { count(Date.now()); go(); }, Math.max(ms, 1000));
    };
    plan(); document.addEventListener("visibilitychange", plan); addEventListener("online", plan); addEventListener("offline", plan);
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", plan); removeEventListener("online", plan); removeEventListener("offline", plan); };
  }, [mode, shown, go]);
  const label = pending ? "Wird aktualisiert" : now === null ? "Aktualisieren" : `${updatedLabel(shown, now)}${offline ? ", keine Verbindung" : ""}`;
  return <button type="button" className={`v-refresh${pending ? " busy" : ""}`} onClick={go} disabled={pending} aria-label={`${label}. Jetzt aktualisieren`} title="Jetzt aktualisieren" data-refresh>
    <SIcon n="refresh" /><span className="t">{label}</span></button>;
}
