// Poisson-Modell mit optionaler Dixon-Coles-Korrektur niedriger Ergebnisse (rho, Standard 0 = reines Poisson).
const fact = (n: number) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
export const pois = (k: number, l: number) => Math.exp(-l) * Math.pow(l, k) / fact(k);
export function scoreMatrix(lh: number, la: number, rho = 0, max = 10): number[][] {
  const m: number[][] = []; let sum = 0;
  for (let i = 0; i <= max; i++) { m[i] = []; for (let j = 0; j <= max; j++) {
    let tau = 1;
    if (i === 0 && j === 0) tau = 1 - lh * la * rho; else if (i === 0 && j === 1) tau = 1 + lh * rho;
    else if (i === 1 && j === 0) tau = 1 + la * rho; else if (i === 1 && j === 1) tau = 1 - rho;
    m[i][j] = Math.max(0, pois(i, lh) * pois(j, la) * tau); sum += m[i][j];
  } }
  return m.map((r) => r.map((v) => v / sum));
}
export function markets(m: number[][]) {
  let home = 0, draw = 0, away = 0, btts = 0; const tot: number[] = [];
  m.forEach((row, i) => row.forEach((p, j) => {
    if (i > j) home += p; else if (i === j) draw += p; else away += p;
    if (i > 0 && j > 0) btts += p; tot[i + j] = (tot[i + j] ?? 0) + p;
  }));
  const over = (line: number) => tot.reduce((a, p, g) => a + (g > line ? p : 0), 0);
  const lines = [0.5, 1.5, 2.5, 3.5, 4.5];
  return {
    "1X2": { home, draw, away },
    doubleChance: { "1X": home + draw, "12": home + away, X2: draw + away },
    drawNoBet: { home: home / (home + away), away: away / (home + away) },
    overUnder: Object.fromEntries(lines.map((l) => [l, { over: over(l), under: 1 - over(l) }])),
    btts: { yes: btts, no: 1 - btts },
  };
}
export type TeamTable = { gp: number; gf: number; ga: number };
/** Erwartete Tore aus Tabellenwerten (Saison gesamt). Shrinkage zum Ligaschnitt, k = Pseudospiele. */
export function lambdas(home: TeamTable, away: TeamTable, leagueAvgGoals: number, adv = 1.12, k = 5) {
  const rate = (g: number, gp: number) => (g + k * leagueAvgGoals) / (gp + k);
  const attH = rate(home.gf, home.gp) / leagueAvgGoals, defH = rate(home.ga, home.gp) / leagueAvgGoals;
  const attA = rate(away.gf, away.gp) / leagueAvgGoals, defA = rate(away.ga, away.gp) / leagueAvgGoals;
  const sample = Math.min(home.gp, away.gp);
  return { lh: leagueAvgGoals * attH * defA * adv, la: leagueAvgGoals * attA * defH / adv, sample, quality: sample >= 15 ? "gut" : sample >= 8 ? "mittel" : "niedrig" } as const;
}
