// Gütemaße für Wahrscheinlichkeiten. Alles reine Funktionen, damit sie testbar sind.
export type Obs = { p: number; hit: boolean };
export const MIN_N = 30; // darunter ist keine Aussage belastbar
const EPS = 1e-6;
export const brier = (o: Obs[]) => (o.length ? o.reduce((s, x) => s + (x.p - (x.hit ? 1 : 0)) ** 2, 0) / o.length : null);
export const logLoss = (o: Obs[]) => (o.length ? o.reduce((s, x) => { const p = Math.min(1 - EPS, Math.max(EPS, x.p)); return s - Math.log(x.hit ? p : 1 - p); }, 0) / o.length : null);
/** Wilson-Intervall (95 %) für eine Trefferquote. */
export function wilson(k: number, n: number, z = 1.96): [number, number] | null {
  if (n <= 0) return null;
  const p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, (c - m) / d), Math.min(1, (c + m) / d)];
}
export type Bucket = { von: number; bis: number; n: number; erwartet: number; tatsaechlich: number; ci: [number, number] | null };
/** Gruppiert nach vorhergesagter Wahrscheinlichkeit (Standard: 10-%-Stufen). Leere Stufen entfallen. */
export function buckets(o: Obs[], step = 0.1): Bucket[] {
  const map = new Map<number, Obs[]>();
  for (const x of o) { const i = Math.min(Math.floor(x.p / step + 1e-9), Math.round(1 / step) - 1); map.set(i, [...(map.get(i) ?? []), x]); }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([i, xs]) => {
    const k = xs.filter((x) => x.hit).length;
    return { von: i * step, bis: (i + 1) * step, n: xs.length, erwartet: xs.reduce((s, x) => s + x.p, 0) / xs.length, tatsaechlich: k / xs.length, ci: wilson(k, xs.length) };
  });
}
export type Summary = { n: number; hits: number; erwartet: number | null; tatsaechlich: number | null; brier: number | null; logLoss: number | null; baselineBrier: number | null; skill: number | null; ausreichend: boolean };
/** Skill = 1 − Brier/Brier(Basisrate). Über 0 heißt: besser als die Trefferquote der Stichprobe als feste Vorhersage. */
export function summarize(o: Obs[]): Summary {
  const n = o.length, hits = o.filter((x) => x.hit).length, base = n ? hits / n : null;
  const b = brier(o), bb = base === null ? null : base * (1 - base);
  return { n, hits, erwartet: n ? o.reduce((s, x) => s + x.p, 0) / n : null, tatsaechlich: base, brier: b, logLoss: logLoss(o), baselineBrier: bb, skill: b !== null && bb ? 1 - b / bb : null, ausreichend: n >= MIN_N };
}
