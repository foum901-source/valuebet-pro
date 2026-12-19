/** Feste Aufgaben (Missionen) und Einladungs-Regeln als reine Konfiguration. Inaktiv, keine Bezahlung, keine Auszahlung.
 *  Belohnungen: Credits und In-App-Dinge ohne Geldwert. Aufgaben sind echte Handlungen, kein Zufall. */
export type Task = { id: string; name: string; period: "tag" | "woche"; target: number; credits: number };
export const TASKS: Task[] = [
  { id: "besuch", name: "App öffnen", period: "tag", target: 1, credits: 1 },
  { id: "tipp3", name: "3 Spiele im Tippspiel tippen", period: "tag", target: 3, credits: 3 },
  { id: "kommentar", name: "1 Kommentar schreiben", period: "tag", target: 1, credits: 2 },
  { id: "umfrage", name: "An einer Umfrage teilnehmen", period: "tag", target: 1, credits: 2 },
  { id: "tage5", name: "An 5 Tagen der Woche aktiv sein", period: "woche", target: 5, credits: 20 },
  { id: "rueckblick", name: "Wochenrückblick ansehen", period: "woche", target: 1, credits: 5 },
];
export const taskDone = (t: Task, progress: number) => Number.isFinite(progress) && progress >= t.target;
export const creditsEarned = (progress: Record<string, number>) => TASKS.reduce((a, t) => a + (taskDone(t, progress[t.id] ?? 0) ? t.credits : 0), 0);

/** Einladung: Beide bekommen 1 Premium-Monat, sobald die eingeladene Person einen Monat bezahlt und nicht erstattet hat.
 *  Nur ein Schritt (keine Mehrstufigkeit, keine Provision auf Einladungen der Eingeladenen). Obergrenze gegen Missbrauch. */
export const REFERRAL = { monateProFreund: 1, maxMonateProJahr: 6 } as const;
export function referralMonths(paidFriends: number, alreadyGranted: number): number {
  if (!Number.isInteger(paidFriends) || paidFriends < 0) return 0;
  const grant = paidFriends * REFERRAL.monateProFreund;
  return Math.max(0, Math.min(grant, REFERRAL.maxMonateProJahr) - Math.max(0, alreadyGranted));
}
