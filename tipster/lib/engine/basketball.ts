// Basketball-Modell (NBA): erwartete Punkte aus Saisonschnitten, Siegwahrscheinlichkeit über Normalverteilung der Punktedifferenz.
// Annahmen (NICHT validiert, nur grobe Setzungen): Heimvorteil ADV Punkte, Streuung der Differenz SIGMA Punkte.
export type PointsTable = { gp: number; gf: number; ga: number };
export const ADV = 2.5, SIGMA = 12, SHRINK = 5;
/** Standardnormal-Verteilungsfunktion (Abramowitz/Stegun 7.1.26 über erf). */
export function phi(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2);
  return x >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}
/** leagueAvg = durchschnittliche Punkte eines Teams pro Spiel. Rückgabe: erwartete Punkte, Siegwahrscheinlichkeit Heim (Verlängerung eingerechnet, kein Unentschieden). */
/** neutral = Spiel an neutralem Ort (laut Quelle): dann gibt es keinen Heimbonus, die erstgenannte Mannschaft ist nur formal "Heim". */
export function basketball(home: PointsTable, away: PointsTable, leagueAvg: number, neutral = false) {
  const adv = neutral ? 0 : ADV;
  const rate = (p: number, gp: number) => (p + SHRINK * leagueAvg) / (gp + SHRINK);
  const offH = rate(home.gf, home.gp), defH = rate(home.ga, home.gp), offA = rate(away.gf, away.gp), defA = rate(away.ga, away.gp);
  const eh = leagueAvg + (offH - leagueAvg) + (defA - leagueAvg) + adv / 2;
  const ea = leagueAvg + (offA - leagueAvg) + (defH - leagueAvg) - adv / 2;
  const sample = Math.min(home.gp, away.gp), pHome = phi((eh - ea) / SIGMA);
  return { eh, ea, margin: eh - ea, total: eh + ea, pHome, pAway: 1 - pHome, sample, neutral, quality: sample >= 20 ? "gut" : sample >= 10 ? "mittel" : "niedrig" } as const;
}
