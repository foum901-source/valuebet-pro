import { Bet, netProfit } from "./odds";
export type Tx = { type: "deposit" | "withdrawal"; amount: number };
/** Einzahlungen und Auszahlungen verfälschen die sportliche Performance nicht. */
export function summarize(start: number, bets: Bet[], txs: Tx[] = []) {
  const settled = bets.filter((b) => !["open", "void"].includes(b.status));
  const profit = settled.reduce((a, b) => a + netProfit(b), 0);
  const deposits = txs.filter((t) => t.type === "deposit").reduce((a, t) => a + t.amount, 0);
  const withdrawals = txs.filter((t) => t.type === "withdrawal").reduce((a, t) => a + t.amount, 0);
  const openStake = bets.filter((b) => b.status === "open").reduce((a, b) => a + b.stake, 0);
  const turnover = settled.reduce((a, b) => a + b.stake, 0);
  const wins = settled.filter((b) => netProfit(b) > 0).length;
  let cum = 0, peak = 0, maxDD = 0, streak = 0, maxStreak = 0;
  for (const b of settled) {
    const p = netProfit(b); cum += p; peak = Math.max(peak, cum); maxDD = Math.max(maxDD, peak - cum);
    if (p < 0) { streak++; maxStreak = Math.max(maxStreak, streak); } else streak = 0;
  }
  const balance = start + deposits - withdrawals + profit;
  return { profit, balance, openStake, available: balance - openStake, turnover, roi: turnover ? profit / turnover : 0,
    hitRate: settled.length ? wins / settled.length : 0, settled: settled.length, maxDrawdown: maxDD, maxLosingStreak: maxStreak };
}
