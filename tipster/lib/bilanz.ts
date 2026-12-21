/** Auswertungen der Bilanz: Serie, Wettbewerbe, Monate, Verlauf, CSV. Reine Funktionen auf ausgewerteten Vorhersagen. */
import { summarize, MIN_N, type Obs, type Summary } from "./metrics";
export type BRow = { fixture_id: string; market: string; selection: string; model_prob: number; status: "gewonnen" | "verloren"; league: string; kickoff: string; home?: string; away?: string; settled_at?: string | null };
const obs = (r: BRow[]): Obs[] => r.map((x) => ({ p: Number(x.model_prob), hit: x.status === "gewonnen" }));
const t = (r: BRow) => Date.parse(r.kickoff);
/** Pro Spiel zählt die wahrscheinlichste Ergebnis-Auswahl des Modells (1X2). Serie = Spiele in Folge, in denen sie stimmte. Nur Spiele mit Anstoßzeit. */
export function streak(rows: BRow[]): { current: number; best: number; games: number } {
  const per = new Map<string, BRow>();
  for (const r of rows) { if (r.market !== "Ergebnis" || !Number.isFinite(t(r))) continue; const c = per.get(r.fixture_id); if (!c || Number(r.model_prob) > Number(c.model_prob)) per.set(r.fixture_id, r); }
  const seq = [...per.values()].sort((a, b) => t(a) - t(b)).map((r) => r.status === "gewonnen");
  let best = 0, run = 0;
  for (const h of seq) { run = h ? run + 1 : 0; best = Math.max(best, run); }
  return { current: run, best, games: seq.length };
}
export function byLeague(rows: BRow[]): { league: string; s: Summary; spiele: number }[] {
  const m = new Map<string, BRow[]>();
  for (const r of rows) m.set(r.league || "unbekannt", [...(m.get(r.league || "unbekannt") ?? []), r]);
  return [...m.entries()].map(([league, rs]) => ({ league, s: summarize(obs(rs)), spiele: new Set(rs.map((x) => x.fixture_id)).size })).sort((a, b) => b.s.n - a.s.n);
}
const month = (r: BRow) => new Date(t(r)).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" }).slice(0, 7);
export function byMonth(rows: BRow[]): { monat: string; s: Summary }[] {
  const m = new Map<string, BRow[]>();
  for (const r of rows) { if (!Number.isFinite(t(r))) continue; const k = month(r); m.set(k, [...(m.get(k) ?? []), r]); }
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([monat, rs]) => ({ monat, s: summarize(obs(rs)) }));
}
/** Laufender Brier-Score nach Anstoßzeit: Wert nach den ersten k Vorhersagen. Erst ab MIN_N Punkten sinnvoll, davor leer. */
export function brierCurve(rows: BRow[], maxPoints = 40): number[] {
  const o = rows.filter((r) => Number.isFinite(t(r))).sort((a, b) => t(a) - t(b)).map((r) => ({ p: Number(r.model_prob), hit: r.status === "gewonnen" }));
  if (o.length < MIN_N) return [];
  const out: number[] = []; let s = 0;
  const every = Math.max(1, Math.floor(o.length / maxPoints));
  o.forEach((x, i) => { s += (x.p - (x.hit ? 1 : 0)) ** 2; if (i + 1 >= MIN_N && ((i + 1) % every === 0 || i === o.length - 1)) out.push(s / (i + 1)); });
  return out;
}
/** CSV-Zelle: Anführungszeichen verdoppeln, Formelzeichen am Anfang entschärfen (Schutz vor Tabellen-Formeln). */
export const csvCell = (v: unknown) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",;\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
export function toCsv(rows: BRow[]): string {
  const head = ["Anstoß", "Wettbewerb", "Heim", "Auswärts", "Markt", "Auswahl", "Modell-Wahrscheinlichkeit", "Ergebnis"];
  const body = rows.map((r) => [r.kickoff, r.league, r.home, r.away, r.market, r.selection, Number(r.model_prob).toFixed(4), r.status].map(csvCell).join(";"));
  return "\ufeff" + [head.join(";"), ...body].join("\r\n") + "\r\n";
}
