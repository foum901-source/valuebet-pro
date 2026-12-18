import { ev, kelly, margin, removeMargin } from "./engine/odds";
import { scoreMatrix, markets, lambdas } from "./engine/poisson";
import { standings } from "./providers/espn";
import type { StakeOdds } from "./providers/oddspapi";
import { factor, adjustProb } from "./learn";
import type { Cal } from "./db";
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\b(fc|afc|cf|sc|the)\b/g, "").replace(/[^a-z0-9]/g, "");
export const sameTeam = (a: string, b: string) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || x.includes(y) || y.includes(x)); };
export type ValueRow = { market: string; pick: string; odds: number; prob: number; ev: number; kelly: number };
/** Vergleich Modell-Wahrscheinlichkeit gegen Stake-Quote. Ohne ESPN-Tabelle gibt es kein Modell -> nur Marktquoten + Marge. */
export async function analyse(home: string, away: string, odds: StakeOdds, slug = "eng.1", cal: Cal[] | null = null) {
  const st = await standings(slug).catch(() => []);
  const h = st.find((x) => sameTeam(x.team, home)), a = st.find((x) => sameTeam(x.team, away));
  const avg = st.length ? st.reduce((s, x) => s + x.gf, 0) / st.reduce((s, x) => s + x.gp, 0) : 0;
  const margins: Record<string, number> = {};
  if (odds.x12) margins["1X2"] = margin(odds.x12);
  if (odds.btts) margins["Beide treffen"] = margin([odds.btts.yes, odds.btts.no]);
  for (const [l, t] of Object.entries(odds.totals)) margins[`Über/Unter ${l}`] = margin([t.over, t.under]);
  if (!h || !a || !(avg > 0)) return { rows: [] as ValueRow[], margins, model: null };
  const l = lambdas(h, a, avg), mk = markets(scoreMatrix(l.lh, l.la));
  const rows: ValueRow[] = [];
  const add = (market: string, pick: string, o: number | undefined, p0: number) => { const p = adjustProb(p0, factor(cal, market, slug)); if (o) rows.push({ market, pick, odds: o, prob: p, ev: ev(p, o), kelly: kelly(p, o, 0.25) }); };
  if (odds.x12) { add("Ergebnis", "Heimsieg", odds.x12[0], mk["1X2"].home); add("Ergebnis", "Unentschieden", odds.x12[1], mk["1X2"].draw); add("Ergebnis", "Auswärtssieg", odds.x12[2], mk["1X2"].away); }
  if (odds.btts) { add("Beide treffen", "Ja", odds.btts.yes, mk.btts.yes); add("Beide treffen", "Nein", odds.btts.no, mk.btts.no); }
  add("Doppelte Chance", "1X", odds.dc?.["1X"], mk.doubleChance["1X"]); add("Doppelte Chance", "12", odds.dc?.["12"], mk.doubleChance["12"]); add("Doppelte Chance", "X2", odds.dc?.X2, mk.doubleChance.X2);
  for (const [line, t] of Object.entries(odds.totals)) { const m = mk.overUnder[Number(line)]; if (m) { add("Tore", `Über ${line}`, t.over, m.over); add("Tore", `Unter ${line}`, t.under, m.under); } }
  rows.sort((x, y) => y.ev - x.ev);
  const marketFair = odds.x12 ? removeMargin(odds.x12) : null;
  return { rows, margins, model: { lh: l.lh, la: l.la, sample: l.sample, quality: l.quality, marketFair } };
}
