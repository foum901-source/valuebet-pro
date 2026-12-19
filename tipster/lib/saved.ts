/** Gemerkte und zuletzt angesehene Spiele liegen nur im Browser dieses Geräts (localStorage). */
export type SavedMatch = { id: string; title: string; kickoff: string };
export const RECENT_KEY = "tp_recent", MERK_KEY = "tp_merk", SAVED_EVENT = "tp-saved", MAX_RECENT = 8, MAX_MERK = 100;
const ID = /^[a-z0-9._-]{1,40}:\d{1,14}$/i;
const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 90);
export function validItem(x: unknown): x is SavedMatch {
  const o = x as SavedMatch;
  return !!o && typeof o.id === "string" && ID.test(o.id) && typeof o.title === "string" && clean(o.title).length > 0 && typeof o.kickoff === "string" && Number.isFinite(Date.parse(o.kickoff));
}
export function parseSaved(raw: string | null, max: number): SavedMatch[] {
  try {
    const v = JSON.parse(raw ?? "[]");
    if (!Array.isArray(v)) return [];
    const seen = new Set<string>();
    return v.filter(validItem).map((x) => ({ id: x.id, title: clean(x.title), kickoff: x.kickoff })).filter((x) => !seen.has(x.id) && !!seen.add(x.id)).slice(0, max);
  } catch { return []; }
}
/** Neuester Eintrag zuerst, ohne Doppelte, höchstens MAX_RECENT. Ungültige Einträge werden ignoriert. */
export function pushRecent(list: SavedMatch[], item: SavedMatch): SavedMatch[] {
  if (!validItem(item)) return list;
  return [{ id: item.id, title: clean(item.title), kickoff: item.kickoff }, ...list.filter((x) => x.id !== item.id)].slice(0, MAX_RECENT);
}
export function toggleSaved(list: SavedMatch[], item: SavedMatch): SavedMatch[] {
  if (!validItem(item)) return list;
  return list.some((x) => x.id === item.id) ? list.filter((x) => x.id !== item.id) : [{ id: item.id, title: clean(item.title), kickoff: item.kickoff }, ...list].slice(0, MAX_MERK);
}
