// Sportartspezifische Ergebnisformate (V5). Jede Sportart hat ihre eigene Struktur und ihre eigenen Regeln; nichts wird von einer anderen übernommen.
// Grundsatz für alle: Ein fehlender Stand ist nie 0, und was nicht gespielt wurde, wird nicht ergänzt.
export type Period = { label: string; a: number | null; b: number | null; kind: "reg" | "ot" | "so" };
/** Mannschaftssport: Fußball (Halbzeiten, Verlängerung, Elfmeterschießen), Eishockey (Drittel, Verlängerung, Penaltyschießen), Basketball (Viertel, Verlängerungen). */
export type TeamResult = { kind: "team"; periods: Period[] };
export type Score = { a: number; b: number };
/** Summe der Abschnitte einer Art. null, wenn kein solcher Abschnitt vorliegt oder einer davon keinen Stand hat. */
export function sumPeriods(r: TeamResult, kinds: Period["kind"][]): Score | null {
  const ps = r.periods.filter((p) => kinds.includes(p.kind));
  if (!ps.length || ps.some((p) => p.a == null || p.b == null)) return null;
  return { a: ps.reduce((s, p) => s + p.a!, 0), b: ps.reduce((s, p) => s + p.b!, 0) };
}
/** Stand nach regulärer Spielzeit (ohne Verlängerung und ohne Penalty- oder Elfmeterschießen). */
export const regulation = (r: TeamResult) => sumPeriods(r, ["reg"]);
/** Stand einschließlich Verlängerung, ohne Penalty- oder Elfmeterschießen. */
export const afterOvertime = (r: TeamResult): Score | null => (r.periods.some((p) => p.kind === "ot") ? sumPeriods(r, ["reg", "ot"]) : regulation(r));
/** Offizieller Endstand. Eishockey: Der Sieger des Penaltyschießens erhält genau ein Tor. Fußball: Das Elfmeterschießen zählt nicht zum Ergebnis. Basketball: Verlängerungen zählen voll. */
export function officialFinal(r: TeamResult, sport: "fussball" | "eishockey" | "basketball"): { score: Score; suffix: string } | null {
  const base = afterOvertime(r), so = sumPeriods(r, ["so"]), hadOt = r.periods.some((p) => p.kind === "ot");
  if (!base) return null;
  if (so && so.a !== so.b) {
    if (sport === "eishockey") return { score: { a: base.a + (so.a > so.b ? 1 : 0), b: base.b + (so.b > so.a ? 1 : 0) }, suffix: "n. P." };
    if (sport === "fussball") return { score: base, suffix: `n. E. (${so.a}:${so.b})` };
  }
  return { score: base, suffix: hadOt ? "n. V." : "" };
}

export type TennisSet = { a: number; b: number; tb?: [number, number] };
export type TennisResult = { kind: "tennis"; sets: TennisSet[]; end?: "aufgabe" | "kampflos" | "unterbrochen"; retired?: "a" | "b" };
/** Ein Satz ist entschieden bei 6 Spielen mit zwei Vorsprung, bei 7:5 oder 7:6. Ein angefangener Satz zählt nicht als gewonnen. */
export const setDone = (s: TennisSet) => { const hi = Math.max(s.a, s.b), lo = Math.min(s.a, s.b); return (hi === 6 && hi - lo >= 2) || (hi === 7 && lo >= 5 && lo <= 6); };
/** Gewonnene Sätze. Bei Aufgabe bleibt das Teilergebnis stehen, es wird kein weiterer Satz erfunden. */
export function setsWon(r: TennisResult): Score {
  const done = r.sets.filter(setDone);
  return { a: done.filter((s) => s.a > s.b).length, b: done.filter((s) => s.b > s.a).length };
}

export type MapResult = { name: string; a: number | null; b: number | null; state: "post" | "live" | "offen" };
export type SeriesResult = { kind: "serie"; bestOf: number; maps: MapResult[] };
/** Serienstand: nur beendete Maps mit vollständigem Ergebnis. Eine nicht gespielte Map bleibt offen und zählt für niemanden. */
export function seriesScore(r: SeriesResult): Score {
  const done = r.maps.filter((m) => m.state === "post" && m.a != null && m.b != null && m.a !== m.b);
  return { a: done.filter((m) => m.a! > m.b!).length, b: done.filter((m) => m.b! > m.a!).length };
}
export const seriesDecided = (r: SeriesResult) => { const s = seriesScore(r), need = Math.floor(r.bestOf / 2) + 1; return s.a >= need || s.b >= need; };

export type RankRow = { name: string; games: (number | null)[]; wins: number | null; elims: number | null; total: number | null };
export type RankResult = { kind: "rangliste"; rows: RankRow[]; rules: ("total" | "wins" | "elims")[] };
/** Rangliste nach den Turnierregeln (Reihenfolge der Kriterien in rules). Teilnehmer ohne Gesamtstand stehen am Ende und erhalten keinen Platz. */
export function ranked(r: RankResult): (RankRow & { place: number | null })[] {
  const has = r.rows.filter((x) => x.total != null), none = r.rows.filter((x) => x.total == null);
  const cmp = (x: RankRow, y: RankRow) => { for (const k of r.rules) { const d = (y[k] ?? -Infinity) - (x[k] ?? -Infinity); if (d) return d; } return x.name.localeCompare(y.name, "de"); };
  const tie = (x: RankRow, y: RankRow) => r.rules.every((k) => (x[k] ?? null) === (y[k] ?? null));
  const sorted = [...has].sort(cmp), out: (RankRow & { place: number | null })[] = [];
  sorted.forEach((x, i) => out.push({ ...x, place: i > 0 && tie(sorted[i - 1], x) ? out[i - 1].place : i + 1 }));
  return [...out, ...none.sort((x, y) => x.name.localeCompare(y.name, "de")).map((x) => ({ ...x, place: null }))];
}

export type FightMethod = "ko" | "tko" | "aufgabe" | "punkte" | "unentschieden" | "no_contest" | "abbruch";
/** Wertung einer Runde im 10-Punkte-System: 10:9 für a, 10:9 für b oder 10:10. */
export type RoundCall = "a" | "b" | "even";
export type FightResult = { kind: "kampf"; rounds: number; round?: number; time?: string; method?: FightMethod; winner?: "a" | "b" | null; official?: { judge: string; calls: RoundCall[] }[] };
/** Summe einer Wertungskarte. Gezählt werden nur die eingetragenen Runden. */
export const cardSum = (calls: (RoundCall | null)[]): Score => ({ a: calls.reduce((s, c) => s + (c ? (c === "b" ? 9 : 10) : 0), 0), b: calls.reduce((s, c) => s + (c ? (c === "a" ? 9 : 10) : 0), 0) });
/** Zahl der vollständig ausgetragenen Runden. Die Runde, in der ein Kampf endet oder gerade läuft, ist nicht abgeschlossen und erhält keine Wertung. */
export function completedRounds(r: FightResult): number {
  if (r.method === "punkte" || r.method === "unentschieden") return r.rounds;
  if (r.round == null) return 0;
  return Math.max(0, Math.min(r.rounds, r.round - 1));
}
const METHOD: Record<FightMethod, string> = { ko: "K. o.", tko: "Technischer K. o.", aufgabe: "Aufgabe", punkte: "Punktsieg", unentschieden: "Unentschieden", no_contest: "Ohne Wertung (No Contest)", abbruch: "Abbruch" };
export function fightOutcome(r: FightResult, a: string, b: string): string | null {
  if (!r.method) return null;
  const who = r.winner === "a" ? a : r.winner === "b" ? b : null, at = r.round ? `, Runde ${r.round}${r.time ? ` (${r.time})` : ""}` : "";
  if (r.method === "unentschieden" || r.method === "no_contest") return METHOD[r.method];
  return `${who ? `Sieg ${who} · ` : ""}${METHOD[r.method]}${r.method === "punkte" ? "" : at}`;
}
export type Result = TeamResult | TennisResult | SeriesResult | RankResult | FightResult;
