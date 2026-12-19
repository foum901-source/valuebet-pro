/** "Vorher gesagt": gespeicherte Ergebnis-Vorhersagen eines Spiels, geordnet Heim, Remis, Auswaerts. */
export type VorherRow = { selection: string; model_prob: number; status: string };
const ORDER = ["Heimsieg", "Unentschieden", "Auswärtssieg"];
export function vorherSorted(rows: VorherRow[]): VorherRow[] {
  return rows.filter((r) => ORDER.includes(r.selection) && Number.isFinite(Number(r.model_prob))).sort((a, b) => ORDER.indexOf(a.selection) - ORDER.indexOf(b.selection));
}
export const statusText = (s: string) => (s === "gewonnen" ? "traf ein" : s === "verloren" ? "traf nicht ein" : s === "void" ? "ungültig" : "offen");
