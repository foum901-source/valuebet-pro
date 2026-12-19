// Walk-forward-Test für 1X2-Modelle. Reine Funktionen, keine Netzwerkzugriffe.
// Zweck: Ein neues Modell (v2) darf das aktuelle nur ersetzen, wenn dieser Test es auf echten, zeitlich getrennten Daten belegt.
import { scoreMatrix, markets, lambdas, type TeamTable } from "./engine/poisson";
export type HistMatch = { date: string; home: string; away: string; hg: number; ag: number };
export type P3 = { home: number; draw: number; away: number };
export type Predictor = (history: HistMatch[], m: HistMatch) => P3 | null;
const outcome = (m: HistMatch): "home" | "draw" | "away" => (m.hg > m.ag ? "home" : m.hg === m.ag ? "draw" : "away");
/** Mehrklassen-Brier (0 = perfekt, 2 = maximal falsch). */
export const brier3 = (p: P3, o: "home" | "draw" | "away") => (p.home - +(o === "home")) ** 2 + (p.draw - +(o === "draw")) ** 2 + (p.away - +(o === "away")) ** 2;
export const logLoss3 = (p: P3, o: "home" | "draw" | "away") => -Math.log(Math.min(1 - 1e-6, Math.max(1e-6, p[o])));
export type Row = { date: string; id: string; brier: number; ll: number };
export class DuplicateIdError extends Error {}
/** Pro Spiel nur Daten VOR dessen Anstoßtag (strikt früher), damit nichts aus der Zukunft einfließt. */
export function walkForward(matches: HistMatch[], pred: Predictor, minHistory = 50): Row[] {
  const s = [...matches].sort((a, b) => a.date.localeCompare(b.date));
  const rows: Row[] = [];
  for (const m of s) {
    const hist = s.filter((x) => x.date.slice(0, 10) < m.date.slice(0, 10));
    if (hist.length < minHistory) continue;
    const p = pred(hist, m);
    if (!p || ![p.home, p.draw, p.away].every(Number.isFinite) || Math.abs(p.home + p.draw + p.away - 1) > 1e-6) continue;
    const o = outcome(m);
    rows.push({ date: m.date, id: `${m.date}|${m.home}|${m.away}`, brier: brier3(p, o), ll: logLoss3(p, o) });
  }
  return rows;
}
/** Das aktuelle Produktivmodell (Tabellenwerte -> Poisson), aufgebaut nur aus der übergebenen Vorgeschichte. */
/** Saison: ab Juli beginnt eine neue (Europa). Das Produktivmodell nutzt nur die Tabelle der laufenden Saison, daher hier ebenso. */
export const seasonOf = (date: string) => { const d = new Date(date); return d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; };
export const currentModel: Predictor = (all, m) => {
  const hist = all.filter((x) => seasonOf(x.date) === seasonOf(m.date));
  const t = new Map<string, TeamTable>();
  let goals = 0;
  for (const x of hist) {
    for (const [team, gf, ga] of [[x.home, x.hg, x.ag], [x.away, x.ag, x.hg]] as const) { const r = t.get(team) ?? { gp: 0, gf: 0, ga: 0 }; r.gp++; r.gf += gf; r.ga += ga; t.set(team, r); }
    goals += x.hg + x.ag;
  }
  const h = t.get(m.home), a = t.get(m.away);
  if (!h || !a || !hist.length) return null;
  const l = lambdas(h, a, goals / (2 * hist.length));
  return markets(scoreMatrix(l.lh, l.la))["1X2"];
};
export type Verdict = { n: number; meanDiff: number | null; ci: [number, number] | null; verdict: "v2 besser (belegt)" | "v2 schlechter (belegt)" | "kein Nachweis"; grund: string };
/** Gepaarter Vergleich a (aktuell) gegen b (neu) auf denselben Spielen. diff = Brier(b) − Brier(a); negativ = b besser.
 *  "belegt" nur ab MIN_PAIRS Spielen und wenn das 95-%-Intervall der Differenz die 0 nicht enthält. */
export function compare(a: Row[], b: Row[], MIN_PAIRS = 300): Verdict {
  const bm = new Map(b.map((r) => [r.id, r])), d: number[] = [], dl: number[] = [];
  if (bm.size !== b.length || new Set(a.map((r) => r.id)).size !== a.length) throw new DuplicateIdError("doppelte Spiel-IDs (gleicher Tag, gleiche Paarung)");
  for (const r of a) { const x = bm.get(r.id); if (x) { d.push(x.brier - r.brier); dl.push(x.ll - r.ll); } }
  const n = d.length;
  if (n < 2) return { n, meanDiff: null, ci: null, verdict: "kein Nachweis", grund: "zu wenige gemeinsame Spiele" };
  const mean = d.reduce((s, x) => s + x, 0) / n, se = Math.sqrt(d.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1) / n);
  const ci: [number, number] = [mean - 1.96 * se, mean + 1.96 * se];
  if (n < MIN_PAIRS) return { n, meanDiff: mean, ci, verdict: "kein Nachweis", grund: `nur ${n} Spiele, nötig sind ${MIN_PAIRS}` };
  const mll = dl.reduce((s, x) => s + x, 0) / n, sell = Math.sqrt(dl.reduce((s, x) => s + (x - mll) ** 2, 0) / (n - 1) / n), llHi = mll + 1.96 * sell, llLo = mll - 1.96 * sell;
  if (ci[1] < 0 && llHi >= 0) return { n, meanDiff: mean, ci, verdict: "kein Nachweis", grund: "Brier besser, Log Loss nicht eindeutig: beide Maße müssen zustimmen" };
  if (ci[0] > 0 && llLo <= 0) return { n, meanDiff: mean, ci, verdict: "kein Nachweis", grund: "Brier schlechter, Log Loss nicht eindeutig" };
  if (ci[1] < 0) return { n, meanDiff: mean, ci, verdict: "v2 besser (belegt)", grund: "Intervall komplett unter 0" };
  if (ci[0] > 0) return { n, meanDiff: mean, ci, verdict: "v2 schlechter (belegt)", grund: "Intervall komplett über 0" };
  return { n, meanDiff: mean, ci, verdict: "kein Nachweis", grund: "Intervall enthält 0, Unterschied nicht belegt" };
}
