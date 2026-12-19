/** Alter eines Zeitstempels als lesbarer deutscher Text. Reine Funktion (testbar), `now` wird übergeben. */
export function ageLabel(iso: string | undefined | null, now: number = Date.now()): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "Alter unbekannt";
  const s = Math.round((now - t) / 1000);
  if (s < -60) return "Zeitstempel liegt in der Zukunft";
  if (s < 60) return "gerade eben";
  const m = Math.floor(s / 60);
  if (m < 60) return `vor ${m} Min.`;
  const h = Math.floor(m / 60);
  if (h < 24) return `vor ${h} Std.`;
  const d = Math.floor(h / 24);
  return `vor ${d} ${d === 1 ? "Tag" : "Tagen"}`;
}
/** true, wenn der Zeitstempel fehlt/ungültig ist oder älter als maxMinutes. */
export function isStale(iso: string | undefined | null, maxMinutes: number, now: number = Date.now()): boolean {
  const t = iso ? Date.parse(iso) : NaN;
  return !Number.isFinite(t) || (now - t) / 60000 > maxMinutes;
}
