/** Free/Premium-Konzept als reine Konfiguration. Noch KEINE Bezahlung und KEINE Sperre aktiv: PLAN_GATING steht aus, bis Preise, Zahlungsanbieter und Recht geklärt sind. */
export type Plan = "free" | "premium";
export type Feature = "spiele" | "modell" | "marktquote" | "premiumAnalyse" | "tiefeStatistik" | "tippspiel" | "credits" | "erinnerungen" | "wochenrueckblick";
export const PLAN_GATING = false;
const FREE: Feature[] = ["spiele", "modell", "tippspiel", "credits", "erinnerungen", "wochenrueckblick"];
const PREMIUM: Feature[] = [...FREE, "marktquote", "premiumAnalyse", "tiefeStatistik"];
export const featuresOf = (p: Plan): Feature[] => (p === "premium" ? PREMIUM : FREE);
/** Solange PLAN_GATING aus ist, ist alles sichtbar (heutiger Stand). */
export const can = (p: Plan, f: Feature, gating = PLAN_GATING) => !gating || featuresOf(p).includes(f);

/** Credits: nur verdient, nie kaufbar, keine Auszahlung, kein Geldwert. Einlösbar nur in der App. */
export const CREDIT_RULES = { richtigerTipp: 5, tagesSerie3: 10, wochenSerie: 25, tagGespielt: 1, levelAuf: 20 } as const;
export type Reward = { id: string; name: string; cost: number; premiumOnly: boolean };
export const REWARDS: Reward[] = [
  { id: "boost24", name: "Punkte-Boost 24 Stunden (x1,2)", cost: 100, premiumOnly: false },
  { id: "rahmen", name: "Profilrahmen", cost: 150, premiumOnly: false },
  { id: "monat", name: "1 Monat Premium", cost: 1500, premiumOnly: false },
];
export function creditsForTip(correct: boolean, dayStreakLen: number): number {
  if (!correct) return 0;
  return CREDIT_RULES.richtigerTipp + (dayStreakLen >= 3 ? CREDIT_RULES.tagesSerie3 : 0);
}
export const canRedeem = (balance: number, r: Reward) => Number.isFinite(balance) && balance >= r.cost;
/** Credits aus einem bewerteten Tipp: richtig = 5, plus 10 bei Serien-Boost (mindestens 3 richtige in Folge). */
export const creditsForScored = (s: { correct: boolean; mult: number }) => (s.correct ? CREDIT_RULES.richtigerTipp + (s.mult > 1 ? CREDIT_RULES.tagesSerie3 : 0) : 0);
