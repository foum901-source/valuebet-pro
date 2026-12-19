/** Fortschrittspfad ("Saison-Pass") als reine Konfiguration. Noch nicht aktiv, keine Bezahlung gebaut.
 *  Stufe kommt aus den Tippspiel-Punkten (levelOf). Belohnungen sind nur In-App-Dinge ohne Geldwert.
 *  Echtgeld-Gutscheine sind bewusst NICHT enthalten: erst nach anwaltlicher Prüfung (bezahlter Zugang plus Gewinn mit Zufallsanteil ist Glücksspiel-Risiko). */
export type PassReward = { level: number; track: "free" | "pass"; kind: "credits" | "boost" | "rahmen" | "titel" | "premiumTage"; amount?: number; name: string };
export const PASS_REWARDS: PassReward[] = [
  { level: 2, track: "free", kind: "credits", amount: 20, name: "20 Credits" },
  { level: 3, track: "free", kind: "boost", name: "Punkte-Boost 24 h" },
  { level: 4, track: "free", kind: "titel", name: "Titel: Analyst" },
  { level: 6, track: "free", kind: "credits", amount: 50, name: "50 Credits" },
  { level: 2, track: "pass", kind: "rahmen", name: "Goldrahmen" },
  { level: 3, track: "pass", kind: "credits", amount: 40, name: "40 Credits" },
  { level: 5, track: "pass", kind: "boost", name: "Punkte-Boost 48 h" },
  { level: 6, track: "pass", kind: "premiumTage", amount: 7, name: "7 Tage Premium" },
  { level: 8, track: "pass", kind: "titel", name: "Titel: Stratege Gold" },
];
export const PASS_ACTIVE = false;
/** Freigeschaltete Belohnungen für eine Stufe. Der Pass-Pfad nur mit gekauftem Pass. */
export const unlocked = (level: number, hasPass: boolean) => PASS_REWARDS.filter((r) => r.level <= level && (r.track === "free" || hasPass));
