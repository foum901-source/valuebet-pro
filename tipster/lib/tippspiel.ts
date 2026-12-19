/** Tippspiel nur mit Punkten (kein Geld, kein Einsatz). Reine Funktionen: Punkte, Serien-Boost, Ranglisten, Level. */
export type TipPick = "H" | "D" | "A";
export const isTipPick = (v: unknown): v is TipPick => v === "H" || v === "D" || v === "A";
export type Tip = { device_id: string; fixture_id: string; pick: TipPick; prob: number; kickoff: string; created_at?: string; copied_from?: string | null };
/** Schwerer Tipp = mehr Punkte: 10 geteilt durch die Modellwahrscheinlichkeit zum Tippzeitpunkt, zwischen 10 und 60. */
export const pointsFor = (prob: number) => (prob > 0 && prob <= 1 ? Math.min(60, Math.max(10, Math.round(10 / prob))) : 10);
/** Ausgang des Spiels aus den ausgewerteten Ergebnis-Vorhersagen des Modells (die gewonnene Auswahl ist der Ausgang). */
export function outcomeOf(rows: { selection: string; status: string }[]): TipPick | null {
  const w = rows.filter((r) => r.status === "gewonnen").map((r) => (r.selection === "Heimsieg" ? "H" : r.selection === "Unentschieden" ? "D" : r.selection === "Auswärtssieg" ? "A" : null));
  return w.length === 1 && w[0] ? w[0] : null;
}
export const streakBoost = (streak: number) => (streak >= 5 ? 1.5 : streak >= 3 ? 1.2 : 1);
export type Scored = { tip: Tip; correct: boolean; base: number; mult: number; points: number };
/** Bewertet beendete Tipps je Gerät in Anstoßreihenfolge. Ab 3 richtigen in Folge x1,2, ab 5 x1,5. Tipps ohne bekannten Ausgang zählen nicht. */
export function scoreTips(tips: Tip[], outcomes: Map<string, TipPick>): Scored[] {
  const byDev = new Map<string, Tip[]>();
  for (const t of tips) if (outcomes.has(t.fixture_id) && Number.isFinite(Date.parse(t.kickoff))) byDev.set(t.device_id, [...(byDev.get(t.device_id) ?? []), t]);
  const out: Scored[] = [];
  for (const list of byDev.values()) {
    let run = 0;
    for (const tip of list.sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff) || a.fixture_id.localeCompare(b.fixture_id))) {
      const correct = outcomes.get(tip.fixture_id) === tip.pick;
      run = correct ? run + 1 : 0;
      const base = correct ? pointsFor(tip.prob) : 0, mult = correct ? streakBoost(run) : 1;
      out.push({ tip, correct, base, mult, points: Math.round(base * mult) });
    }
  }
  return out;
}
const day = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
/** Wochenschlüssel (Montag der Woche, Berliner Datum), damit Wochen eindeutig und sortierbar sind. */
export function weekKey(iso: string): string {
  const [y, m, d] = day(iso).split("-").map(Number), dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7));
  return dt.toISOString().slice(0, 10);
}
export type Period = "heute" | "woche" | "gesamt";
export const isPeriod = (v: unknown): v is Period => v === "heute" || v === "woche" || v === "gesamt";
export type Row = { device_id: string; points: number; tips: number; correct: number };
export function board(scored: Scored[], period: Period, now: Date = new Date()): Row[] {
  const n = now.toISOString(), keep = (s: Scored) => period === "gesamt" || (period === "heute" ? day(s.tip.kickoff) === day(n) : weekKey(s.tip.kickoff) === weekKey(n));
  const m = new Map<string, Row>();
  for (const s of scored.filter(keep)) { const r = m.get(s.tip.device_id) ?? { device_id: s.tip.device_id, points: 0, tips: 0, correct: 0 }; r.points += s.points; r.tips++; r.correct += s.correct ? 1 : 0; m.set(s.tip.device_id, r); }
  return [...m.values()].sort((a, b) => b.points - a.points || b.correct - a.correct || a.tips - b.tips || a.device_id.localeCompare(b.device_id));
}
/** Level aus Punkten: Level L beginnt bei 50·L·(L−1) Punkten (Level 2: 100, Level 3: 300, Level 4: 600 …). */
export function levelOf(xp: number) {
  const x = Math.max(0, Math.floor(xp)); let L = 1;
  while (50 * (L + 1) * L <= x) L++;
  return { level: L, xp: x, from: 50 * L * (L - 1), to: 50 * (L + 1) * L };
}
export const TIERS = ["Neuling", "Beobachter", "Analyst", "Stratege", "Experte", "Meister", "Legende"];
export const tierName = (level: number) => TIERS[Math.min(TIERS.length - 1, Math.floor((level - 1) / 2))];
/** Tage in Folge (Berliner Datum) mit mindestens einem Tipp, endend heute oder gestern. */
export function dayStreak(createdAts: string[], now: Date = new Date()): number {
  const days = new Set(createdAts.filter((x) => Number.isFinite(Date.parse(x))).map(day));
  // Über Kalenderdaten statt 24-Stunden-Schritte, damit Zeitumstellungen nichts verschieben.
  const [y, m, d0] = day(now.toISOString()).split("-").map(Number);
  let t = Date.UTC(y, m - 1, d0);
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  if (!days.has(iso(t))) t -= 86400e3;
  let n = 0; while (days.has(iso(t))) { n++; t -= 86400e3; }
  return n;
}
