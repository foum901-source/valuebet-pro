import type { Cal } from "./db";
/** Lern-Korrektur: Wie oft ist das Modell in diesem Markt/dieser Liga wirklich eingetroffen, verglichen mit der erwarteten Quote?
 *  Wenig Daten -> kaum Korrektur (Gewicht n/(n+30)), nie mehr als ±20 %. */
export function factor(cal: Cal[] | null, market: string, league: string): number {
  const c = cal?.find((x) => x.market === market && x.league === league);
  if (!c || !c.n || !c.erwartet || c.tatsaechlich == null) return 1;
  const ratio = Math.min(1.2, Math.max(0.8, c.tatsaechlich / c.erwartet)), w = c.n / (c.n + 30);
  return 1 + w * (ratio - 1);
}
export const adjustProb = (p: number, f: number) => Math.min(0.97, Math.max(0.01, p * f));
