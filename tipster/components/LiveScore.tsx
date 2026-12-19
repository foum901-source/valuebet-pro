"use client";
import { useEffect, useState } from "react";
import { LIVE_INTERVAL_MS, shouldPoll, type LiveState } from "@/lib/live";
// Ein gemeinsamer Abfrager für alle Live-Spiele auf der Seite: eine Anfrage alle 15 s, pausiert bei verdecktem Tab,
// nach 8 Fehlern in Folge Stopp (keine Endlosschleife).
type Sub = { kickoff: string; cbs: Set<(s: LiveState) => void> };
const subs = new Map<string, Sub>(), stampCbs = new Set<(t: string, ok: boolean) => void>();
let timer: ReturnType<typeof setInterval> | null = null, fails = 0, busy = false;
async function tick() {
  if (busy || typeof document === "undefined" || document.hidden || !subs.size) return;
  busy = true;
  try {
    const ids = [...subs].slice(0, 30).map(([id, s]) => `${id}|${s.kickoff}`).join(",");
    const r = await fetch(`/api/live?ids=${encodeURIComponent(ids)}`, { cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { items: LiveState[]; fetchedAt: string };
    fails = 0;
    for (const it of j.items) subs.get(it.id)?.cbs.forEach((cb) => cb(it));
    stampCbs.forEach((cb) => cb(j.fetchedAt || new Date().toISOString(), true));
  } catch {
    fails++; stampCbs.forEach((cb) => cb("", false));
    if (fails >= 8 && timer) { clearInterval(timer); timer = null; }
  } finally { busy = false; }
}
const onVis = () => { if (!document.hidden) void tick(); };
function start() { if (!timer) { fails = 0; timer = setInterval(() => void tick(), LIVE_INTERVAL_MS); document.addEventListener("visibilitychange", onVis); void tick(); } }
function stop() { if (timer && !subs.size) { clearInterval(timer); timer = null; document.removeEventListener("visibilitychange", onVis); } }
function useLive(initial: LiveState, kickoff: string): LiveState {
  const [s, setS] = useState(initial);
  useEffect(() => {
    if (!shouldPoll(initial.state, kickoff)) return;
    const sub = subs.get(initial.id) ?? { kickoff, cbs: new Set() };
    sub.cbs.add(setS); subs.set(initial.id, sub); start();
    return () => { sub.cbs.delete(setS); if (!sub.cbs.size) subs.delete(initial.id); stop(); };
  }, [initial.id, initial.state, kickoff]);
  return s;
}
/** Anzeige links oben im Spiel: LIVE mit Minute, Abgeschlossen oder Anstoßzeit (wird selbst aktualisiert). */
export function LiveClock({ initial, kickoff, when }: { initial: LiveState; kickoff: string; when: string }) {
  const s = useLive(initial, kickoff);
  return s.state === "in" ? <span className="live">LIVE {s.clock}</span> : s.state === "post" ? <span className="chip">ABGESCHLOSSEN</span> : <span className="mu">{when}</span>;
}
export function LiveScoreNum({ initial, kickoff }: { initial: LiveState; kickoff: string }) {
  const s = useLive(initial, kickoff);
  return s.state === "pre" ? null : <b className="score">{s.homeScore} : {s.awayScore}</b>;
}
/** Zeitstempel der letzten erfolgreichen Abfrage, damit sichtbar ist, wie frisch der Stand ist. */
export function LiveStamp() {
  const [t, setT] = useState(""), [err, setErr] = useState(false);
  useEffect(() => { const cb = (x: string, ok: boolean) => { setErr(!ok); if (ok) setT(x); }; stampCbs.add(cb); return () => { stampCbs.delete(cb); }; }, []);
  if (!t && !err) return null;
  const at = t ? new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Berlin" }) : "";
  return <div className="mu" style={err ? { color: "#f5a524", fontSize: 12 } : { fontSize: 12 }}>{err ? "Live-Aktualisierung gerade gestört, letzter Stand" : "Live-Stand"}{at ? ` ${at} Uhr` : ""} · Quelle ESPN, alle 15 s abgefragt, Verzögerung der Quelle unbekannt</div>;
}
