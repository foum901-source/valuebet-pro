/** Favoriten (Wettbewerbe) liegen nur im Browser dieses Geräts (localStorage), nicht in der Datenbank. */
export const FAV_KEY = "tp_favs", FAVONLY_KEY = "tp_favonly", FAV_EVENT = "tp-favs", MAX_FAVS = 50;
/** Liest die gespeicherte Liste defensiv: alles Ungültige wird verworfen. */
export function parseFavs(raw: string | null): string[] {
  try {
    const v = JSON.parse(raw ?? "[]");
    if (!Array.isArray(v)) return [];
    return [...new Set(v.filter((x): x is string => typeof x === "string" && /^[a-z0-9._-]{1,40}$/i.test(x)))].slice(0, MAX_FAVS);
  } catch { return []; }
}
export function toggleFav(list: string[], slug: string): string[] {
  if (!/^[a-z0-9._-]{1,40}$/i.test(slug)) return list;
  return list.includes(slug) ? list.filter((x) => x !== slug) : [...list, slug].slice(-MAX_FAVS);
}
