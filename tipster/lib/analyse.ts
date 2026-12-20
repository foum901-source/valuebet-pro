// Analyse eines Spiels in Worten, vollständig aus den Zahlen des getesteten Modells abgeleitet (kein Sprachmodell, keine erfundenen Werte).
// Einsteiger und Experten sehen dieselben Fakten; unterschiedlich sind nur Tiefe und Fachsprache (F12).
import { sportOfSlug } from "./ev";
export type AModel = { kind?: "basketball"; neutral?: boolean; quality: "gut" | "mittel" | "niedrig"; sample: number; lh: number; la: number; picks: { pick: string; prob: number; market: string }[]; scorers: { team: "home" | "away"; name: string; goals: number }[]; ranks?: { home: number; away: number; teams: number } };
export type Analyse = { kind: "fussball" | "eishockey" | "basketball" | "keine"; kern: string; einfach: string; faktoren: { text: string; beleg: string }[]; gegen: string; unsicher: string; fehlt: string[]; probs: { key: "H" | "D" | "A"; label: string; p: number }[]; offen?: boolean };
/** Steht unter jeder Analyse, in beiden Erklärtiefen: Kein Modell der App ist validiert. */
export const MODELL_HINWEIS = "Einfaches Modell, nicht validiert.";
// Ab hier gilt ein Ausgang als klar vorn: mindestens 55 % oder mindestens 5 Prozentpunkte vor dem zweiten. Darunter heißt es "offenes Spiel".
const KLAR = 0.55, ABSTAND = 0.05;
const pct = (p: number) => `${Math.round(p * 100)} %`;
const de = (n: number, d: number) => n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
/** eis: Eishockey. Das Tormodell rechnet dort nur die reguläre Spielzeit; ein Gleichstand nach 60 Minuten geht in die Verlängerung. Das wird in jeder Aussage genannt. */
export function analyse(m: { home: string; away: string; slug?: string; model?: AModel }, source: string): Analyse {
  const md = m.model, g = (k: string) => md?.picks.find((p) => p.market === "Ergebnis" && p.pick === k)?.prob;
  const pH = g("Heimsieg"), pD = g("Unentschieden"), pA = g("Auswärtssieg");
  if (!md || pH === undefined || pA === undefined) return { kind: "keine", kern: "Für dieses Spiel gibt es keine Modellrechnung.", einfach: "Hier fehlen die Tabellenwerte beider Mannschaften, zum Beispiel bei einem Pokalspiel.", faktoren: [], gegen: "", unsicher: "", fehlt: ["Tabellenwerte beider Mannschaften"], probs: [] };
  const bb = md.kind === "basketball", eis = !bb && sportOfSlug(m.slug ?? "") === "eishockey", z = eis ? " nach 60 Minuten" : "";
  const probs: Analyse["probs"] = [{ key: "H", label: `Sieg ${m.home}${z}`, p: pH }, ...(pD !== undefined ? [{ key: "D" as const, label: `Unentschieden${z}`, p: pD }] : []), { key: "A", label: `Sieg ${m.away}${z}`, p: pA }];
  const sorted = [...probs].sort((x, y) => y.p - x.p), best = sorted[0], offen = best.p < KLAR && best.p - (sorted[1]?.p ?? 0) < ABSTAND, team = best.key === "H" ? m.home : best.key === "A" ? m.away : null;
  // Keine Häufigkeitsaussagen ("in x von 10 Spielen"): Das wären Behauptungen über beobachtete Spiele, die ein nicht validiertes Modell nicht deckt.
  const wert = `${pct(best.p)}${eis ? " für einen Sieg nach 60 Minuten" : ""}`;
  const kern = offen ? `Offenes Spiel${eis ? " in der regulären Spielzeit" : ""}: Das Modell sieht keinen klaren Favoriten (höchster Wert ${pct(best.p)}).`
    : !team ? `Das Modell hält ein Unentschieden${z} für den wahrscheinlichsten Ausgang (${pct(best.p)}).`
    : best.p >= 0.6 ? `${team} geht laut Modell klar favorisiert ins Spiel (${wert}).` : `${team} hat laut Modell einen Vorteil (${wert}), entschieden ist nichts.`;
  const einfach = (offen ? "Beide Seiten liegen in der Rechnung nah beieinander. Eine klare Richtung geben die Zahlen nicht her."
    : !team ? `Die Rechnung sieht beide Mannschaften fast gleichauf. Ein Unentschieden${z} ist mit ${pct(best.p)} der wahrscheinlichste einzelne Ausgang.`
    : `${team} ist nach den Zahlen im Vorteil. Das Modell gibt ${team} ${pct(best.p)} für einen Sieg${z}.`) + (eis ? " Gerechnet wird nur die reguläre Spielzeit. Bei Gleichstand folgen Verlängerung oder Penaltyschießen, dafür gibt es keine Rechnung." : "");
  const faktoren: Analyse["faktoren"] = [];
  if (md.ranks) faktoren.push({ text: `Tabellenplatz ${md.ranks.home} gegen ${md.ranks.away} (von ${md.ranks.teams}).`, beleg: `Tabelle von ${source}` });
  faktoren.push(bb ? { text: `Erwartete Punkte ${de(md.lh, 0)} zu ${de(md.la, 0)}, berechnet aus den Saisonschnitten beider Teams.`, beleg: "Punkteschnitt-Modell aus der Tabelle" }
    : { text: `Erwartete Tore ${de(md.lh, 1)} zu ${de(md.la, 1)}, berechnet aus den Saisontoren beider Mannschaften.`, beleg: "Poisson-Modell aus der Tabelle" });
  const sc = md.scorers[0];
  faktoren.push(sc && !bb ? { text: `${sc.name} hat ${sc.goals} Saisontore für ${sc.team === "home" ? m.home : m.away}.`, beleg: `Spielerdaten von ${source}` } : { text: `Grundlage sind ${md.sample} Spiele pro Mannschaft in dieser Saison.`, beleg: `Tabelle von ${source}` });
  const gegen = `Das Modell rechnet mit ${100 - Math.round(best.p * 100)} % für einen anderen Ausgang. Es kennt weder Aufstellung noch Verletzungen oder die Form der letzten Wochen.`;
  const unsicher = `Datenqualität ${md.quality}: Grundlage sind ${md.sample} Spiele pro Mannschaft.${bb ? ` Das Basketball-Modell ist nicht validiert. Heimvorteil und Streuung sind feste Annahmen.${md.neutral ? " Neutraler Spielort laut Quelle: Es ist kein Heimbonus eingerechnet." : ""}` : eis ? " Das Eishockey-Modell ist ein einfaches Tormodell für die reguläre Spielzeit und nicht validiert." : " Das Fußball-Modell ist ein einfaches Tormodell und nicht validiert. Wie oft es bisher richtig lag, zeigt die Modellgüte."}`;
  return { kind: bb ? "basketball" : eis ? "eishockey" : "fussball", kern, einfach, faktoren: faktoren.slice(0, 3), gegen, unsicher, fehlt: ["Aufstellungen", "Verletzungen und Sperren", "Form der letzten Spiele", bb || eis ? "Ruhetage und Reisen" : "Belastung und Wetter"], probs, offen };
}
/** Was sich seit der zuletzt gelesenen Fassung wesentlich geändert hat (F14): nur Verschiebungen ab drei Prozentpunkten, keine Meldung bei bloßer Rundung. */
export type ReadSnap = { at: string; p: Record<string, number> };
export function changedSince(prev: ReadSnap | null, now: Analyse): { label: string; vorher: number; jetzt: number }[] {
  if (!prev) return [];
  return now.probs.filter((x) => typeof prev.p[x.key] === "number" && Math.abs(prev.p[x.key] - x.p) >= 0.03).map((x) => ({ label: x.label, vorher: prev.p[x.key], jetzt: x.p }));
}
export const readSnap = (a: Analyse, at: string): ReadSnap => ({ at, p: Object.fromEntries(a.probs.map((x) => [x.key, Math.round(x.p * 1000) / 1000])) });
