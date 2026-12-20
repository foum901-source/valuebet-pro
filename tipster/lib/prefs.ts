// Persönliche Sportauswahl (V6.1). Reine Funktionen ohne Browser und ohne Netz, damit sie testbar sind.
// Gespeichert wird nur auf dem Gerät (Cookie "tp_sports"), damit schon der Server die passende Seite liefert. Der Cookie enthält nur die Kürzel der Sportarten.
import { SPORTS, sportLabel, type SportKey } from "./sport";
export const SPORTS_COOKIE = "tp_sports";
/** null heißt: alle Sportarten. Sonst eine echte Teilmenge in der festen Reihenfolge der App. */
export type Mine = SportKey[] | null;
/** chosen: Die Person hat schon gewählt oder die Abfrage übersprungen. Solange das fehlt, fragt die App beim Öffnen einmal nach. */
export type MineState = { chosen: boolean; mine: Mine };
const ORDER: SportKey[] = SPORTS.map((s) => s.key);
/** Bringt eine Auswahl in die feste Form: nur bekannte Sportarten, ohne Dubletten, in fester Reihenfolge. Leer oder vollständig heißt "alle". */
export function normMine(keys: readonly unknown[] | null | undefined): Mine {
  if (!keys) return null;
  const k = ORDER.filter((x) => keys.includes(x));
  return k.length === 0 || k.length === ORDER.length ? null : k;
}
/** Liest den Cookie. Sein Inhalt ist nicht vertrauenswürdig: Unbekanntes wird verworfen. Fehlt der Cookie, wurde noch nicht gewählt. */
export function parseMine(v: unknown): MineState {
  if (typeof v !== "string" || !v.trim()) return { chosen: false, mine: null };
  return { chosen: true, mine: normMine(v.slice(0, 120).split(".")) };
}
export const serializeMine = (m: Mine): string => normMine(m)?.join(".") ?? "alle";
export const inMine = (sport: SportKey, mine: Mine): boolean => !mine || mine.includes(sport);
/** Sichtbare Sportarten: ohne Auswahl oder mit Schalter alle, sonst nur die eigenen. */
export const visibleSports = (mine: Mine, all = false): SportKey[] => (all || !mine ? [...ORDER] : [...mine]);
export const hiddenCount = (mine: Mine): number => (mine ? ORDER.length - mine.length : 0);
/** Events im Umfang der Sportauswahl: ohne Auswahl oder mit Schalter alle, sonst die eigenen Sportarten.
 *  keep nennt, was die Person selbst gemerkt hat (Stern, Glocke, Tipp, eigenes Team): Das bleibt immer sichtbar, auch aus einer nicht gewählten Sportart. */
export const inScope = <T extends { sport: SportKey }>(evs: T[], mine: Mine, all = false, keep?: (e: T) => boolean): T[] => (!mine || all ? evs : evs.filter((e) => mine.includes(e.sport) || !!keep?.(e)));
/** Der Schalter "Alle Sportarten" gilt als an, wenn die Adresse ihn trägt oder eine Sportart außerhalb der eigenen Auswahl ausdrücklich aufgerufen wird (Direktlink).
 *  So bleibt jede Sportart mit einem Tipp erreichbar, ohne dass sich die gespeicherte Auswahl ändert. */
export const allOn = (mine: Mine, flag: boolean, sport: SportKey | "alle" = "alle"): boolean => !!mine && (flag || (sport !== "alle" && !mine.includes(sport)));
/** Kurzer Text zur Auswahl: "Alle Sportarten", "Fußball", "Fußball und Eishockey", "Fußball, Eishockey und Basketball", ab vier "Fußball, Eishockey und 2 weitere". */
export function mineLabel(mine: Mine): string {
  if (!mine) return "Alle Sportarten";
  const n = mine.map(sportLabel);
  if (n.length === 1) return n[0];
  if (n.length <= 3) return `${n.slice(0, -1).join(", ")} und ${n[n.length - 1]}`;
  return `${n[0]}, ${n[1]} und ${n.length - 2} weitere`;
}
