/** Wurde die Wette mit diesem Endstand gewonnen? Null = Markt unbekannt (bleibt offen). */
export function won(market: string, pick: string, h: number, a: number): boolean | null {
  if (market === "Ergebnis") return pick === "Heimsieg" ? h > a : pick === "Auswärtssieg" ? a > h : pick === "Unentschieden" ? h === a : null;
  if (market === "Beide treffen") return pick === "Ja" ? h > 0 && a > 0 : pick === "Nein" ? !(h > 0 && a > 0) : null;
  if (market === "Doppelte Chance") return pick === "1X" ? h >= a : pick === "X2" ? a >= h : pick === "12" ? h !== a : null;
  if (market === "Tore") { const m = /^(Über|Unter) ([\d.]+)$/.exec(pick); if (!m) return null; const t = h + a, l = Number(m[2]); return m[1] === "Über" ? t > l : t < l; }
  return null;
}
