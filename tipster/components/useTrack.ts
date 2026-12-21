"use client";
import { useCallback, useEffect, useState } from "react";
import { TRACK_EVENT, TRACK_KEY, migrateMerk, parseTrack, setTipp, toggleBell, toggleStar, type Snap, type TrackMap } from "@/lib/track";
import { MERK_KEY, MAX_MERK, parseSaved } from "@/lib/saved";
import { TEAM_KEY, TEAM_EVENT, parseTeams } from "@/lib/teams";
import { FAV_KEY, FAV_EVENT, parseFavs } from "@/lib/favs";
import { sportOfSlug } from "@/lib/ev";
import type { Ev } from "@/lib/sport";
import { LIVE_ID } from "@/lib/live";
import { toast, useViewer } from "@/components/Viewer";
import { BELL_SYNC_EVENT, BELL_SYNC_KEY, createBellQueue, parseSync, syncText, type BellSync, type SendResult } from "@/lib/bellsync";
const MIG = "tp_track_mig";
function read(): TrackMap {
  try {
    let m = parseTrack(localStorage.getItem(TRACK_KEY));
    if (!localStorage.getItem(MIG)) { // frühere Merkliste einmalig als Sterne übernehmen
      m = migrateMerk(m, parseSaved(localStorage.getItem(MERK_KEY), MAX_MERK), sportOfSlug);
      localStorage.setItem(TRACK_KEY, JSON.stringify(m)); localStorage.setItem(MIG, "1");
    }
    return m;
  } catch { return {}; }
}
let memory: TrackMap | null = null; // nur belegt, wenn der Browserspeicher gesperrt ist: dann gilt der Stand für diese Sitzung
const load = (): TrackMap => memory ?? read();
function save(m: TrackMap) { try { localStorage.setItem(TRACK_KEY, JSON.stringify(m)); memory = null; } catch { memory = m; } window.dispatchEvent(new Event(TRACK_EVENT)); }
export const snapOf = (e: Ev): Snap => ({ id: e.id, sport: e.sport, comp: e.comp, a: e.a.name, b: e.b.name, kickoff: e.kickoff, timeKind: e.timeKind, href: e.href, ...(e.demo ? { demo: true } : {}) });
/** Stern, Glocke und Tipp vom Gerät. m ist null, bis der Browser geladen hat (Server und erster Aufbau stimmen so überein). */
export function useTrack() {
  const [m, set] = useState<TrackMap | null>(null);
  useEffect(() => { const u = () => set(load()); u(); window.addEventListener(TRACK_EVENT, u); window.addEventListener("storage", u); return () => { window.removeEventListener(TRACK_EVENT, u); window.removeEventListener("storage", u); }; }, []);
  const star = useCallback((s: Snap) => { const n = toggleStar(load(), s); save(n); return !!n[s.id]?.star; }, []);
  const bell = useCallback((s: Snap) => { const n = toggleBell(load(), s); save(n); return !!n[s.id]?.bell; }, []);
  const tipp = useCallback((s: Snap, pick: string | null) => save(setTipp(load(), s, pick)), []);
  return { m, star, bell, tipp };
}
function useStored<T>(key: string, event: string, parse: (raw: string | null) => T, empty: T): T {
  const [v, set] = useState<T>(empty);
  useEffect(() => { const u = () => { try { set(parse(localStorage.getItem(key))); } catch { set(empty); } }; u(); window.addEventListener(event, u); window.addEventListener("storage", u); return () => { window.removeEventListener(event, u); window.removeEventListener("storage", u); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}
const NONE: string[] = [];
/** Gemerkte Teams und Wettbewerbe (bestehende Speicher, nur dieses Gerät). */
export const useFavTeams = () => useStored(TEAM_KEY, TEAM_EVENT, parseTeams, NONE);
export const useFavLeagues = () => useStored(FAV_KEY, FAV_EVENT, parseFavs, NONE);

/** Tag (JJJJMMTT, UTC) des Anstoßes als Hinweis an den Server, damit auch Spiele in 7, 14 oder 30 Tagen gefunden werden. Die Anstoßzeit prüft der Server selbst. */
export const dayHint = (kickoff: string | null | undefined) => (kickoff && Number.isFinite(Date.parse(kickoff)) ? new Date(kickoff).toISOString().slice(0, 10).replaceAll("-", "") : undefined);
const syncRead = (): Record<string, BellSync> => { try { return parseSync(localStorage.getItem(BELL_SYNC_KEY)); } catch { return {}; } };
let syncMem: Record<string, BellSync> = {};
function syncWrite(id: string, s: BellSync) {
  const all = { ...syncRead(), ...syncMem };
  if (s === "aus") delete all[id]; else all[id] = s;
  syncMem = all;
  try { const { ...keep } = all; for (const [k, v] of Object.entries(keep)) if (v === "einrichten") delete keep[k]; localStorage.setItem(BELL_SYNC_KEY, JSON.stringify(keep)); } catch { /* ohne Speicher gilt der Stand für diese Sitzung */ }
  window.dispatchEvent(new Event(BELL_SYNC_EVENT));
}
/** Zustand der Benachrichtigung je Event (getrennt vom Merken). */
export function useBellSync() {
  const [s, set] = useState<Record<string, BellSync>>({});
  useEffect(() => { const u = () => set({ ...syncRead(), ...syncMem }); u(); window.addEventListener(BELL_SYNC_EVENT, u); window.addEventListener("storage", u); return () => { window.removeEventListener(BELL_SYNC_EVENT, u); window.removeEventListener("storage", u); }; }, []);
  return s;
}
const kickoffs = new Map<string, string | undefined>();
async function sendBell(id: string, on: boolean): Promise<SendResult> {
  let min = 30; try { const n = Number(localStorage.getItem("tp_bell_min")); if (Number.isFinite(n) && n >= 1 && n <= 180) min = n; } catch { /* Standard 30 */ }
  const r = await fetch("/api/glocke", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(on ? { f: id, minutes: min, d: kickoffs.get(id) } : { f: id, off: true }) });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok && j?.ok === true, telegram: j?.telegram, zustellung: j?.zustellung === true, text: typeof j?.text === "string" ? j.text : undefined };
}
// Eine Warteschlange für die ganze Seite: schnelles mehrfaches Antippen schickt am Ende genau den letzten Wunsch.
let queue: ReturnType<typeof createBellQueue> | null = null;
const bellQueue = () => (queue ??= createBellQueue(sendBell, (id, s, r) => { syncWrite(id, s); if (s !== "einrichten") toast(syncText(s, r?.text)); }));
/** Stern und Glocke mit Rückmeldung. Die Glocke merkt das Event immer sofort auf dem Gerät (Meine Tipps).
 *  Die Benachrichtigung wird getrennt eingerichtet; ihr Zustand kommt nur aus einer echten Serverantwort. Gäste und Demo-Events bleiben lokal. */
export function useActions() {
  const { m, star, bell, tipp } = useTrack(), { guest } = useViewer();
  const onBell = useCallback((e: Ev) => {
    // Abmelden geht immer an den Server (auch nach Anpfiff), sonst käme die Ergebnisnachricht trotzdem. Einrichten nur vor Anpfiff.
    const on = bell(snapOf(e)), local = guest || !!e.demo || !LIVE_ID.test(e.id) || (on && e.state !== "pre");
    if (local) { syncWrite(e.id, on ? "lokal" : "aus"); toast(on ? (guest && !e.demo ? "Gemerkt unter Meine Tipps. Benachrichtigungen brauchen ein freigegebenes Gerät." : syncText("lokal")) : syncText("aus")); return; }
    kickoffs.set(e.id, dayHint(e.kickoff));
    if (on) toast(syncText("einrichten"));
    void bellQueue().request(e.id, on);
  }, [bell, guest]);
  /** Erneut versuchen, wenn das Einrichten fehlgeschlagen ist (Glocke bleibt an). */
  const retryBell = useCallback((e: Ev | { id: string; kickoff?: string | null }) => { kickoffs.set(e.id, dayHint(e.kickoff ?? null)); void bellQueue().force(e.id, true); }, []);
  const onStar = useCallback((e: Ev) => { toast(star(snapOf(e)) ? "Als Favorit gemerkt" : "Stern entfernt. Glocke und Tipp bleiben erhalten."); }, [star]);
  return { track: m, onBell, onStar, tipp, retryBell };
}
