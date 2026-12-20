import { MAX_LIVE_ITEMS, type LiveState } from "./live";
type M = { id: string; kickoff: string; state: "pre" | "in" | "post"; clock?: string; homeScore?: number; awayScore?: number };
const H = 3600e3;
/** Spiele, deren Stand frisch nachgeladen werden muss: laufende, und solche, die laut Plan schon laufen müssten, aber noch als "pre" im Zwischenspeicher stehen (bis 4 Std nach Anpfiff). */
export function liveCandidates<T extends M>(ms: T[], nowMs = Date.now()): T[] {
  return ms.filter((m) => {
    if (m.state === "in") return true;
    const t = Date.parse(m.kickoff);
    return m.state === "pre" && Number.isFinite(t) && t <= nowMs + 2 * 60e3 && nowMs - t <= 4 * H;
  }).sort((a, b) => (a.state === "in" ? 0 : 1) - (b.state === "in" ? 0 : 1) || a.kickoff.localeCompare(b.kickoff)).slice(0, MAX_LIVE_ITEMS);
}
/** Legt frische Stände über die Liste. Spiele ohne frischen Stand bleiben unverändert (nichts wird erfunden). */
export function applyFresh<T extends M>(ms: T[], fresh: LiveState[]): T[] {
  const by = new Map(fresh.map((f) => [f.id, f]));
  return ms.map((m) => { const f = by.get(m.id), pair = f?.homeScore !== undefined && f?.awayScore !== undefined; return f ? { ...m, state: f.state, clock: f.clock ?? m.clock, homeScore: pair ? f.homeScore : m.homeScore, awayScore: pair ? f.awayScore : m.awayScore, ...(f.period !== undefined ? { period: f.period } : {}), ...(f.sname ? { sname: f.sname } : {}), ...(f.detail ? { detail: f.detail } : {}), ...(f.lines ? { lines: f.lines } : {}) } : m; });
}
