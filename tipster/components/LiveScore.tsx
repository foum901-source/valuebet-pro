"use client";
import { useEffect, useState } from "react";
import { LIVE_INTERVAL_MS, MAX_LIVE_ITEMS as LIVE_BATCH, nextBatch, shouldPoll, type LiveState } from "@/lib/live";
// Ein gemeinsamer Abfrager für alle Live-Spiele auf der Seite: eine Anfrage alle 15 s, pausiert bei verdecktem Tab,
// Zeitlimit 12 s pro Anfrage, nach 8 Fehlern in Folge Stopp mit sichtbarem Hinweis (keine Endlosschleife).
type Sub = { kickoff: string; cbs: Set<(s: LiveState) => void> };
type Info = { ok: boolean; halted: boolean; at: string; problems: number; found: number; total: number };
const subs = new Map<string, Sub>(), infoCbs = new Set<(i: Info) => void>();
let timer: ReturnType<typeof setInterval> | null = null, fails = 0, busy = false, last: Info | null = null, offset = 0;
const emit = (i: Info) => { last = i; infoCbs.forEach((cb) => cb(i)); };
function detach() { if (timer) { clearInterval(timer); timer = null; } if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVis); }
async function tick() {
  if (busy || typeof document === "undefined" || document.hidden || !subs.size) return;
  busy = true;
  try {
    const total = subs.size, { batch, next } = nextBatch([...subs], offset); offset = next;
    const ids = batch.map(([id, s]) => `${id}|${s.kickoff}`).join(",");
    const r = await fetch(`/api/live?ids=${encodeURIComponent(ids)}`, { cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { items: LiveState[]; missing: string[]; failed: string[] };
    fails = 0;
    for (const it of j.items) { subs.get(it.id)?.cbs.forEach((cb) => cb(it)); if (it.state === "post") subs.delete(it.id); }
    const ats = j.items.map((x) => x.fetchedAt).filter((x): x is string => !!x).sort();
    emit({ ok: true, halted: false, at: ats[0] ?? "", problems: j.missing.length + j.failed.length, found: j.items.length, total });
    if (!subs.size) detach();
  } catch {
    fails++;
    if (fails >= 8) { detach(); emit({ ok: false, halted: true, at: last?.at ?? "", problems: 0, found: 0, total: subs.size }); }
    else emit({ ok: false, halted: false, at: last?.at ?? "", problems: 0, found: 0, total: subs.size });
  } finally { busy = false; }
}
const onVis = () => { if (!document.hidden) void tick(); };
function start() { if (!timer) { fails = 0; timer = setInterval(() => void tick(), LIVE_INTERVAL_MS); document.addEventListener("visibilitychange", onVis); void tick(); } }
function stop() { if (!subs.size) detach(); }
const MAX_WAIT = 6 * 3600e3;
function useLive(initial: LiveState, kickoff: string): LiveState {
  const [s, setS] = useState(initial), [bump, setBump] = useState(0);
  useEffect(() => {
    if (!shouldPoll(initial.state, kickoff)) {
      // Seite wurde vor dem Zeitfenster aufgebaut oder bleibt lange offen: bis 5 Min vor Anstoß warten und dann neu entscheiden.
      const wait = Date.parse(kickoff) - 5 * 60e3 - Date.now();
      if (initial.state === "pre" && wait > 0 && wait < MAX_WAIT) { const t = setTimeout(() => setBump((n) => n + 1), wait + 1000); return () => clearTimeout(t); }
      return;
    }
    const sub = subs.get(initial.id) ?? { kickoff, cbs: new Set() };
    sub.cbs.add(setS); subs.set(initial.id, sub); start();
    return () => { sub.cbs.delete(setS); if (!sub.cbs.size) subs.delete(initial.id); stop(); };
  }, [initial.id, initial.state, kickoff, bump]);
  return s;
}
/** Live-Stände für viele Events auf einmal (Listen, Parallelansicht). Nutzt denselben gemeinsamen Abfrager: eine Anfrage alle 15 s für die ganze Seite. */
export function useLiveMap(items: { id: string; kickoff: string }[]): Map<string, LiveState> {
  const [map, setMap] = useState<Map<string, LiveState>>(() => new Map());
  const key = items.map((i) => `${i.id}|${i.kickoff}`).join(",");
  useEffect(() => {
    if (!key) return;
    const regs = key.split(",").map((part) => {
      const [id, kickoff] = part.split("|"), cb = (st: LiveState) => setMap((m) => new Map(m).set(id, st)), sub = subs.get(id) ?? { kickoff, cbs: new Set<(st: LiveState) => void>() };
      sub.cbs.add(cb); subs.set(id, sub); return { id, cb };
    });
    start();
    return () => { for (const { id, cb } of regs) { const sub = subs.get(id); if (!sub) continue; sub.cbs.delete(cb); if (!sub.cbs.size) subs.delete(id); } stop(); };
  }, [key]);
  return map;
}
/** Anzeige links oben im Spiel: LIVE mit Minute, Abgeschlossen oder Anstoßzeit (wird selbst aktualisiert). */
export function LiveClock({ initial, kickoff, when }: { initial: LiveState; kickoff: string; when: React.ReactNode }) {
  const s = useLive(initial, kickoff);
  return s.state === "in" ? <span className="live">LIVE {s.clock}</span> : s.state === "post" ? <span className="chip">ABGESCHLOSSEN</span> : <span className="mu">{when}</span>;
}
export function LiveScoreNum({ initial, kickoff }: { initial: LiveState; kickoff: string }) {
  const s = useLive(initial, kickoff);
  return s.state === "pre" ? null : <b className="score">{s.homeScore ?? "–"} : {s.awayScore ?? "–"}</b>;
}
/** Zeigt, wie frisch die Live-Stände sind: Quelle, Abrufzeit des ältesten Stands, Störungen und Stopp. Ohne Live-Spiel auf der Seite erscheint nichts. */
export function LiveStamp() {
  const [i, setI] = useState<Info | null>(null);
  useEffect(() => { setI(last); infoCbs.add(setI); return () => { infoCbs.delete(setI); }; }, []);
  if (!i) return null;
  const at = i.at ? new Date(i.at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "";
  const warn = i.halted || !i.ok || i.problems > 0 || !i.found;
  const text = i.halted ? `Live-Aktualisierung gestoppt, bitte Seite neu laden${at ? ` · letzter Stand ${at} Uhr` : ""}`
    : !i.ok ? `Live-Aktualisierung gerade gestört${at ? ` · letzter Stand ${at} Uhr` : ""}`
    : !i.found ? "Spiel in der Quelle nicht gefunden, kein aktueller Live-Stand"
    : `Live-Stand ${at} Uhr${i.problems ? ` · bei ${i.problems} Spiel(en) kein aktueller Stand` : ""} · Quelle ESPN, ${i.total > LIVE_BATCH ? `reihum abgefragt (${i.total} Spiele, jedes etwa alle ${Math.ceil(i.total / LIVE_BATCH) * 15} s)` : "alle 15 s abgefragt"}, Verzögerung der Quelle unbekannt`;
  return <div className="mu" style={warn ? { color: "var(--warn)", fontWeight: 600, fontSize: 12 } : { fontSize: 12 }}>{text}</div>;
}
