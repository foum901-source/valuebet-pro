/** Kosmetik-Katalog (Namensfarben, VIP-Abzeichen, Profilbilder, Rahmen). Nur Optik, kein Vorteil bei Punkten oder Analysen.
 *  Erwerb: mit Credits (verdient) oder später gegen Geld. Inaktiv, keine Bezahlung gebaut. Keine Gutscheine/Geldwerte. */
export type Cosmetic = { id: string; kind: "namensfarbe" | "abzeichen" | "avatar" | "rahmen"; name: string; credits: number | null; vip: boolean };
export const COSMETICS: Cosmetic[] = [
  { id: "farbe-gold", kind: "namensfarbe", name: "Goldener Name", credits: 600, vip: false },
  { id: "farbe-neon", kind: "namensfarbe", name: "Neon-Name", credits: 400, vip: false },
  { id: "abz-vip", kind: "abzeichen", name: "VIP-Abzeichen", credits: null, vip: true },
  { id: "avatar-fuchs", kind: "avatar", name: "Avatar Fuchs", credits: 150, vip: false },
  { id: "avatar-stern", kind: "avatar", name: "Avatar Sternenkicker", credits: 300, vip: false },
  { id: "rahmen-gold", kind: "rahmen", name: "Goldrahmen", credits: 250, vip: false },
];
/** Einlösbar mit Credits? VIP-only Artikel nur mit VIP, solche ohne Credit-Preis nie per Credits. */
export const buyableWithCredits = (c: Cosmetic, balance: number, isVip: boolean) => c.credits !== null && Number.isFinite(balance) && balance >= c.credits && (!c.vip || isVip);
