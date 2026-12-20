/** Einordnung, wie klar das Modellbild eines Spiels ist, und Topspiel-Erkennung. Reine Regeln, kein Sprachmodell. Keine Wettempfehlung. */
export type KModel = { quality: "gut" | "mittel" | "niedrig"; picks: { pick: string; prob: number }[]; ranks?: { home: number; away: number; teams: number } };
export type Klarheit = "klar" | "mittel" | "unsicher";
export const KLAR_AB = 0.55, UNSICHER_UNTER = 0.42;
/** Höchste Wahrscheinlichkeit aus Heim/Remis/Auswärts, oder undefined ohne Modell. */
export function maxProb(m?: KModel): number | undefined {
  const v = ["Heimsieg", "Unentschieden", "Auswärtssieg"].map((k) => m?.picks.find((p) => p.pick === k)?.prob);
  const [h, d, a] = v, ok = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
  // Nur Dreiweg-Modelle (Fußball). Zweiweg-Modelle (Basketball) haben andere Schwellen und bleiben ohne Einordnung.
  if (ok(h) && ok(d) && ok(a)) return Math.max(h, d, a);
  return undefined;
}
/** klar: gute oder mittlere Datenlage und ein Ausgang mit mindestens 55 %. unsicher: dünne Datenlage oder kein Ausgang über 42 %. */
export function klarheit(m?: KModel): Klarheit | undefined {
  const p = maxProb(m);
  if (!m || p === undefined) return undefined;
  if (m.quality === "niedrig" || p < UNSICHER_UNTER) return "unsicher";
  return p >= KLAR_AB ? "klar" : "mittel";
}
/** Wettbewerbe, die immer als Topspiel gelten (Europapokal, Länderturniere). */
export const TOP_SLUGS = new Set(["uefa.champions", "uefa.europa", "uefa.europa.conf", "fifa.world", "uefa.euro", "uefa.nations", "conmebol.libertadores"]);
/** Topspiel: wichtiger Wettbewerb, oder beide Teams in den ersten 6 einer Tabelle mit mindestens 12 Teams (aus der echten Tabelle, nicht geschätzt). */
export function isTopspiel(m: { slug: string; model?: KModel }): boolean {
  if (TOP_SLUGS.has(m.slug)) return true;
  const r = m.model?.ranks;
  return !!r && r.teams >= 12 && r.home <= 6 && r.away <= 6;
}
