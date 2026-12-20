// Meine Tipps (F01): Stern, Glocke und Tipp sind drei unabhängige Zustände je Event-ID. Gespeichert wird nur auf diesem Gerät (localStorage).
// Zu jedem Eintrag liegt ein kleiner Schnappschuss des Events, damit die Liste auch ohne erneuten Datenabruf lesbar bleibt.
import { isSport, type SportKey, type TimeKind } from "./sport";
export type Snap = { id: string; sport: SportKey; comp: string; a: string; b: string; kickoff: string | null; timeKind: TimeKind; href: string; demo?: boolean };
export type Track = { star: boolean; bell: boolean; tipp: string | null; snap: Snap; at: string };
export type TrackMap = Record<string, Track>;
export const TRACK_KEY = "tp_track", TRACK_EVENT = "tp-track", MAX_TRACK = 300;
const ID = /^[a-z0-9._-]{1,40}:[a-z0-9._-]{1,40}$/i, TK: TimeKind[] = ["bestaetigt", "geschaetzt", "anschluss", "unbekannt"];
const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, max) : "");
const okHref = (h: unknown): h is string => typeof h === "string" && /^\/(spiel|demo)\/[^\s"'<>\\]{1,200}$/.test(h) && !h.includes("//");
export function validSnap(x: unknown): Snap | null {
  const o = x as Snap;
  if (!o || typeof o !== "object" || typeof o.id !== "string" || !ID.test(o.id) || !isSport(o.sport) || !okHref(o.href)) return null;
  const a = clean(o.a, 60), b = clean(o.b, 60), k = typeof o.kickoff === "string" && Number.isFinite(Date.parse(o.kickoff)) ? o.kickoff : null;
  if (!a || !b) return null;
  return { id: o.id, sport: o.sport, comp: clean(o.comp, 60), a, b, kickoff: k, timeKind: TK.includes(o.timeKind) ? o.timeKind : k ? "bestaetigt" : "unbekannt", href: o.href, ...(o.demo === true || o.id.startsWith("demo:") ? { demo: true } : {}) };
}
const blank = (snap: Snap, at: string): Track => ({ star: false, bell: false, tipp: null, snap, at });
function put(m: TrackMap, snap: Snap, change: (t: Track) => Track, at: string): TrackMap {
  const s = validSnap(snap);
  if (!s) return m;
  const t = change({ ...(m[s.id] ?? blank(s, at)), snap: s });
  const { [s.id]: _old, ...rest } = m; // eslint-disable-line @typescript-eslint/no-unused-vars
  if (!t.star && !t.bell && !t.tipp) return rest; // Ein Eintrag ohne Stern, Glocke und Tipp verschwindet.
  const next = { ...rest, [s.id]: t }, ids = Object.keys(next);
  if (ids.length <= MAX_TRACK) return next;
  // Voll: den ältesten Eintrag ohne Tipp entfernen (Tipps bleiben immer erhalten).
  const drop = ids.filter((i) => i !== s.id && !next[i].tipp).sort((x, y) => next[x].at.localeCompare(next[y].at))[0];
  if (!drop) return m;
  const { [drop]: _d, ...kept } = next; // eslint-disable-line @typescript-eslint/no-unused-vars
  return kept;
}
const now = () => new Date().toISOString();
/** Stern: ausdrücklich gemerkter Favorit. Schaltet keine Meldungen ein und erzeugt nie einen Tipp. */
export const toggleStar = (m: TrackMap, snap: Snap, at = now()): TrackMap => put(m, snap, (t) => ({ ...t, star: !t.star, at: t.star || t.bell || t.tipp ? t.at : at }), at);
/** Glocke: verfolgt genau dieses Event. Erzeugt nie einen Tipp. Aus heißt: Erinnerung weg, Stern und Tipp bleiben. */
export const toggleBell = (m: TrackMap, snap: Snap, at = now()): TrackMap => put(m, snap, (t) => ({ ...t, bell: !t.bell, at: t.star || t.bell || t.tipp ? t.at : at }), at);
/** Nur diese Funktion erzeugt oder löscht einen Tipp, und nur mit ausdrücklicher Auswahl. */
export const setTipp = (m: TrackMap, snap: Snap, pick: string | null, at = now()): TrackMap => put(m, snap, (t) => ({ ...t, tipp: pick ? clean(pick, 40) || null : null }), at);
export function parseTrack(raw: string | null): TrackMap {
  try {
    const v = JSON.parse(raw ?? "{}");
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: TrackMap = {};
    for (const t of Object.values(v as Record<string, Track>).slice(0, MAX_TRACK * 2)) {
      const snap = validSnap(t?.snap);
      if (!snap) continue;
      const e: Track = { star: t.star === true, bell: t.bell === true, tipp: clean(t.tipp, 40) || null, snap, at: typeof t.at === "string" && Number.isFinite(Date.parse(t.at)) ? t.at : "1970-01-01T00:00:00.000Z" };
      if ((e.star || e.bell || e.tipp) && Object.keys(out).length < MAX_TRACK) out[snap.id] = e;
    }
    return out;
  } catch { return {}; }
}
export type TippFilter = "alle" | "getippt" | "glocke" | "fav";
export const isTippFilter = (v: unknown): v is TippFilter => v === "alle" || v === "getippt" || v === "glocke" || v === "fav";
/** Alle: jedes Event genau einmal. Getippt: nur echte Tipps. Nur Glocke: Glocke ohne Tipp (ein getipptes Event ist nie bloße Erinnerung). Favoriten: nur der ausdrückliche Stern. */
export const inFilter = (t: Track, f: TippFilter) => (f === "alle" ? true : f === "getippt" ? t.tipp !== null : f === "glocke" ? t.bell && t.tipp === null : t.star);
export function listFor(m: TrackMap, f: TippFilter): Track[] {
  const k = (t: Track) => (t.snap.kickoff ? Date.parse(t.snap.kickoff) : Infinity);
  return Object.values(m).filter((t) => inFilter(t, f)).sort((x, y) => k(x) - k(y) || x.snap.id.localeCompare(y.snap.id));
}
export const countsFor = (m: TrackMap) => ({ alle: listFor(m, "alle").length, getippt: listFor(m, "getippt").length, glocke: listFor(m, "glocke").length, fav: listFor(m, "fav").length });
/** "Favoriten" in Heute: verfolgte Events, also Stern oder Glocke (oder Tipp). */
export const followedIds = (m: TrackMap): Set<string> => new Set(Object.keys(m));
/** Hinweis zum Eintrag: Ein Event mit Glocke ohne Tipp heißt ausdrücklich "Nur Benachrichtigungen". */
export const trackLabel = (t: Track) => (t.tipp ? `Dein Tipp: ${t.tipp}` : t.bell ? "Nur Benachrichtigungen" : "Gemerkt");
/** Gruppiert nach Kalendertag (Schlüssel JJJJMMTT über fmt), Einträge ohne Zeit am Ende. */
export function groupByDay(list: Track[], dayKey: (iso: string) => string): { key: string; items: Track[] }[] {
  const out: { key: string; items: Track[] }[] = [];
  for (const t of list) { const k = t.snap.kickoff ? dayKey(t.snap.kickoff) : "offen", last = out[out.length - 1]; if (last && last.key === k) last.items.push(t); else out.push({ key: k, items: [t] }); }
  return out;
}
/** Übernimmt die frühere Merkliste (tp_merk: id, title "A – B", kickoff) einmalig als Sterne. Vorhandene Einträge bleiben unverändert. */
export function migrateMerk(m: TrackMap, old: { id: string; title: string; kickoff: string }[], sportOf: (slug: string) => SportKey, at = now()): TrackMap {
  let out = m;
  for (const o of old) {
    if (out[o.id]) continue;
    const [a, b] = o.title.split(" – "), slug = o.id.split(":")[0];
    if (!a || !b) continue;
    out = put(out, { id: o.id, sport: sportOf(slug), comp: "", a, b, kickoff: o.kickoff, timeKind: "bestaetigt", href: `/spiel/${encodeURIComponent(o.id)}` }, (t) => ({ ...t, star: true, at }), at);
  }
  return out;
}
