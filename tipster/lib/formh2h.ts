/** Formkurve, Direktvergleich, Torverteilung und Stärkevergleich. Reine Funktionen auf bereits geladenen Daten, nichts wird erfunden. */
export type Game = { id: string; date: string; homeId: string; awayId: string; home: string; away: string; hs: number; as: number };
const num = (v: any) => { const n = Number(typeof v === "object" && v ? (v.value ?? v.displayValue) : v); return Number.isFinite(n) ? n : NaN; };
/** Liest den ESPN-Spielplan einer Mannschaft. Nur beendete Spiele mit gültigem Ergebnis. Format: siehe ESPN team schedule (Score als Objekt). */
export function parseSchedule(j: any): Game[] {
  const out: Game[] = [], seen = new Set<string>();
  for (const ev of Array.isArray(j?.events) ? j.events : []) {
    const c = ev?.competitions?.[0];
    if (!c || c.status?.type?.state !== "post" || c.status?.type?.completed === false) continue;
    const h = c.competitors?.find((x: any) => x.homeAway === "home"), a = c.competitors?.find((x: any) => x.homeAway === "away");
    const hs = num(h?.score), as = num(a?.score), date = String(ev.date ?? "");
    if (!h?.team?.id || !a?.team?.id || !Number.isFinite(hs) || !Number.isFinite(as) || !Number.isFinite(Date.parse(date)) || !ev.id || seen.has(String(ev.id))) continue;
    seen.add(String(ev.id));
    out.push({ id: String(ev.id), date, homeId: String(h.team.id), awayId: String(a.team.id), home: String(h.team.displayName ?? ""), away: String(a.team.displayName ?? ""), hs, as });
  }
  return out.sort((x, y) => Date.parse(x.date) - Date.parse(y.date));
}
export type FormItem = { res: "S" | "U" | "N"; opp: string; score: string; home: boolean; date: string };
/** Die letzten n beendeten Spiele aus Sicht der Mannschaft, ältestes zuerst. S = Sieg, U = Unentschieden, N = Niederlage. */
export function formOf(games: Game[], teamId: string, n = 5): FormItem[] {
  return games.filter((g) => g.homeId === teamId || g.awayId === teamId).slice(-n).map((g) => {
    const home = g.homeId === teamId, f = home ? g.hs : g.as, a = home ? g.as : g.hs;
    return { res: f > a ? "S" : f < a ? "N" : "U", opp: home ? g.away : g.home, score: `${g.hs}:${g.as}`, home, date: g.date };
  });
}
export type H2H = { games: Game[]; a: number; d: number; b: number };
/** Spiele der beiden Mannschaften gegeneinander (nur was im übergebenen Spielplan steht), neueste zuerst, höchstens n. */
export function h2hOf(games: Game[], aId: string, bId: string, n = 5): H2H {
  const g = games.filter((x) => (x.homeId === aId && x.awayId === bId) || (x.homeId === bId && x.awayId === aId)).slice(-n).reverse();
  let a = 0, d = 0, b = 0;
  for (const x of g) { const fa = x.homeId === aId ? x.hs : x.as, fb = x.homeId === aId ? x.as : x.hs; if (fa > fb) a++; else if (fa < fb) b++; else d++; }
  return { games: g, a, d, b };
}
/** Wahrscheinlichkeit für 0, 1, 2, 3 und 4+ Tore insgesamt aus der Ergebnismatrix (Zeile = Heimtore, Spalte = Auswärtstore). */
export function totalGoalDist(mx: number[][]): number[] {
  const out = [0, 0, 0, 0, 0];
  mx.forEach((r, i) => r.forEach((p, j) => { out[Math.min(i + j, 4)] += p; }));
  const s = out.reduce((x, y) => x + y, 0);
  return s > 0 ? out.map((x) => x / s) : out;
}
/** Tore pro Spiel im Verhältnis zum Ligaschnitt: Angriff (>1 = stärker als Schnitt) und Abwehr (<1 = weniger Gegentore als Schnitt). Gesamtwerte, keine Heim-/Auswärtstrennung. */
export function strength(t: { gp: number; gf: number; ga: number }, avgGoalsPerTeamGame: number) {
  if (!(t.gp > 0) || !(avgGoalsPerTeamGame > 0)) return null;
  return { attack: t.gf / t.gp / avgGoalsPerTeamGame, defense: t.ga / t.gp / avgGoalsPerTeamGame, gfpg: t.gf / t.gp, gapg: t.ga / t.gp };
}
/** Kurzcode: Wettbewerb und Spielnummer, umkehrbar. "ger.1:401884718" <-> "ger.1_9ab3k". */
export function toShortCode(id: string): string | null {
  const m = /^([a-z0-9.-]{1,40}):(\d{1,14})$/i.exec(id);
  return m ? `${m[1]}_${Number(m[2]).toString(36)}` : null;
}
export function fromShortCode(code: string): string | null {
  const m = /^([a-z0-9.-]{1,40})_([a-z0-9]{1,10})$/i.exec(code.trim());
  if (!m) return null;
  const n = parseInt(m[2].toLowerCase(), 36);
  return Number.isSafeInteger(n) && n > 0 ? `${m[1]}:${n}` : null;
}
