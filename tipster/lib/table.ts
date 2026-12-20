import type { Standing } from "./providers/espn";
export type TableRow = { rank: number; team: string; id?: string; logo?: string; gp: number; w?: number; d?: number; l?: number; gf: number; ga: number; diff: number; pts?: number };
/** Tabellenzeilen aus den Quellwerten. Nichts wird erfunden: fehlende Werte bleiben leer. Sind die Platzierungen der Quelle eindeutig (1..n ohne Doppelte), gelten sie, sonst wird nach Punkten, Torverhältnis und Toren sortiert (zum Beispiel bei zwei Staffeln). */
export function tableRows(st: Standing[]): TableRow[] {
  const rows = st.filter((s) => Number.isFinite(s.gp) && Number.isFinite(s.gf) && Number.isFinite(s.ga)).map((s) => ({ team: s.team, id: s.id, logo: s.logo, gp: s.gp, w: s.w, d: s.d, l: s.l, gf: s.gf, ga: s.ga, diff: s.gf - s.ga, pts: s.pts, rank: s.rank }));
  const ranks = rows.map((r) => r.rank);
  const unique = ranks.every((r) => typeof r === "number" && r > 0) && new Set(ranks).size === ranks.length;
  const sorted = [...rows].sort(unique ? (a, b) => a.rank! - b.rank! : (a, b) => (b.pts ?? (b.w ?? 0)) - (a.pts ?? (a.w ?? 0)) || b.diff - a.diff || b.gf - a.gf || a.team.localeCompare(b.team, "de"));
  return sorted.map((r, i) => ({ ...r, rank: unique ? r.rank! : i + 1 }));
}
/** Spalten, die es in der Quelle wirklich gibt (Fußball: Unentschieden und Punkte, Basketball und Eishockey oft nur Siege und Niederlagen). */
export function tableColumns(rows: TableRow[]) {
  return { w: rows.some((r) => r.w !== undefined), d: rows.some((r) => r.d !== undefined), l: rows.some((r) => r.l !== undefined), pts: rows.some((r) => r.pts !== undefined) };
}
