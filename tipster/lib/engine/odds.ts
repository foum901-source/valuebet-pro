// Deterministische Quotenmathematik. Alle Beträge in Euro als Zahl; Rundung erst bei der Anzeige.
export const implied = (odds: number) => 1 / odds;
export const fairOdds = (p: number) => 1 / p;
/** Erwartungswert je 1 € Einsatz bei binärem Markt ohne Rückerstattung. */
export const ev = (p: number, odds: number) => p * odds - 1;
/** Buchmachermarge = Summe der impliziten Wahrscheinlichkeiten − 1. */
export const margin = (odds: number[]) => odds.reduce((a, o) => a + 1 / o, 0) - 1;
/** Margenbereinigung (proportional). */
export const removeMargin = (odds: number[]) => { const s = odds.reduce((a, o) => a + 1 / o, 0); return odds.map((o) => 1 / o / s); };
/** Kelly-Anteil (0 wenn kein Vorteil), mit Faktor fraction (z. B. 0,25). */
export const kelly = (p: number, odds: number, fraction = 1) => Math.max(0, (p * odds - 1) / (odds - 1)) * fraction;

export type Status = "open" | "won" | "lost" | "void" | "half_won" | "half_lost" | "cashout";
export type Bet = { stake: number; odds: number; status: Status; cashout?: number; deposit?: never };
/** Realisierter Nettogewinn. Offene Wetten zählen nicht, stornierte erzeugen keinen Gewinn. */
export function netProfit(b: Bet): number {
  switch (b.status) {
    case "won": return b.stake * b.odds - b.stake;
    case "lost": return -b.stake;
    case "half_won": return (b.stake / 2) * (b.odds - 1);
    case "half_lost": return -b.stake / 2;
    case "cashout": return (b.cashout ?? 0) - b.stake;
    default: return 0; // open, void
  }
}
/** Gesamtauszahlung bei gewonnener Wette (inkl. Einsatz). */
export const payout = (stake: number, odds: number) => stake * odds;
/** Kombiquote und Kombiwahrscheinlichkeit (Annahme: unabhängige Ereignisse, im UI so kennzeichnen). */
export const combo = (legs: { p: number; odds: number }[]) => ({ odds: legs.reduce((a, l) => a * l.odds, 1), p: legs.reduce((a, l) => a * l.p, 1) });
