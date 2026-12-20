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

/** Legt die Telegram-Erinnerung des freigegebenen Geräts an oder löscht sie. Antwort: ob wirklich zugestellt werden kann (Telegram verknüpft) oder nur in der App gemerkt ist. */
async function syncReminder(e: Ev, on: boolean): Promise<"telegram" | "app"> {
  try {
    let min = 30; try { const n = Number(localStorage.getItem("tp_bell_min")); if (Number.isFinite(n) && n >= 1 && n <= 180) min = n; } catch { /* Standard 30 */ }
    const r = await fetch("/api/glocke", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(on ? { f: e.id, minutes: min } : { f: e.id, off: true }) });
    if (!on || !r.ok) return "app";
    const j = await fetch(`/api/glocke?f=${encodeURIComponent(e.id)}`, { cache: "no-store" }).then((x) => x.json()).catch(() => null);
    return j?.telegram ? "telegram" : "app";
  } catch { return "app"; }
}
/** Stern und Glocke mit Rückmeldung. Die Glocke merkt das Event immer auf dem Gerät. Freigegebene Geräte erhalten zusätzlich die Telegram-Erinnerung, Gäste und Demo-Events lösen keine Server-Abfrage aus. */
export function useActions() {
  const { m, star, bell, tipp } = useTrack(), { guest } = useViewer();
  const onBell = useCallback((e: Ev) => {
    const on = bell(snapOf(e)), local = guest || !!e.demo || !LIVE_ID.test(e.id) || e.state !== "pre";
    toast(on ? (local ? "In der App gemerkt · Push aus. Du findest das Event unter Meine Tipps." : "Gemerkt unter Meine Tipps · Nur Benachrichtigungen") : "Glocke aus. Stern und Tipp bleiben erhalten.");
    if (!local) void syncReminder(e, on).then((r) => { if (on) toast(r === "telegram" ? "Gemerkt und für Telegram angemeldet. Pünktliche Erinnerungen gibt es noch nicht, siehe Einstellungen." : "In der App gemerkt · Push aus. Telegram verknüpfst du in den Einstellungen."); });
  }, [bell, guest]);
  const onStar = useCallback((e: Ev) => { toast(star(snapOf(e)) ? "Als Favorit gemerkt" : "Stern entfernt. Glocke und Tipp bleiben erhalten."); }, [star]);
  return { track: m, onBell, onStar, tipp };
}
