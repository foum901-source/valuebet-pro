// Liest Zusatzfelder aus der ESPN-Tagesliste (Scoreboard). Reine Funktionen, damit sie ohne Netz testbar sind.
// Struktur am 19./20.12.2026 an echten Antworten geprüft (Fußball eng.1, NBA, NHL): status.period, status.type.name/detail, competitors[].linescores[].value,
// competitions[0].details[] (Tore und Karten), competitors[].statistics[], competitions[0].neutralSite. Alles Fehlende bleibt undefined, nichts wird ergänzt.
import { count } from "./stats";
export type MatchEvent = { min: string; sec: number | null; side: "home" | "away" | null; kind: "tor" | "elfmeter" | "eigentor" | "rot" | "gelbrot" | "gelb" | "sonst"; label: string; player?: string; shootout?: boolean };
export type TeamStat = { key: string; label: string; home: string; away: string; hv: number; av: number; pct?: boolean };
const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
export function parseStatus(ev: any): { period?: number; sname?: string; detail?: string; done?: boolean } {
  const st = ev?.status, p = count(st?.period), sname = clean(st?.type?.name, 40), detail = clean(st?.type?.shortDetail ?? st?.type?.detail, 40), c = st?.type?.completed;
  // done: Die Quelle sagt ausdrücklich, ob das Spiel abgeschlossen ist. Fehlt die Angabe, bleibt sie offen (kein geratenes "beendet").
  return { period: p && p <= 20 ? p : undefined, sname: /^STATUS_[A-Z0-9_]+$/.test(sname) ? sname : undefined, detail: detail || undefined, done: c === true ? true : c === false ? false : undefined };
}
/** Abschnittsergebnisse einer Mannschaft (Viertel, Drittel). Ein einziger ungültiger Wert verwirft die ganze Zeile, damit keine Lücke als 0 erscheint. */
export function parseLines(competitor: any): number[] | undefined {
  const l = competitor?.linescores;
  if (!Array.isArray(l) || !l.length || l.length > 12) return undefined;
  const out = l.map((x: any) => count(typeof x?.value === "number" ? Math.round(x.value) : x?.displayValue));
  return out.every((x): x is number => x !== undefined) ? out : undefined;
}
const KIND: Record<MatchEvent["kind"], string> = { tor: "Tor", elfmeter: "Tor (Elfmeter)", eigentor: "Eigentor", rot: "Rote Karte", gelbrot: "Gelb-Rote Karte", gelb: "Gelbe Karte", sonst: "" };
/** Ereignisse eines Fußballspiels (Tore und Karten) in der Reihenfolge der Quelle. */
export function parseEvents(c: any, homeId?: string, awayId?: string): MatchEvent[] {
  const out: MatchEvent[] = [];
  for (const d of Array.isArray(c?.details) ? c.details.slice(0, 80) : []) {
    const min = clean(d?.clock?.displayValue, 8);
    if (!min) continue;
    const tid = d?.team?.id != null ? String(d.team.id) : "", side = tid && tid === homeId ? "home" : tid && tid === awayId ? "away" : null;
    const kind: MatchEvent["kind"] = d?.ownGoal === true ? "eigentor" : d?.scoringPlay === true && d?.penaltyKick === true ? "elfmeter" : d?.scoringPlay === true ? "tor"
      : d?.redCard === true && d?.yellowCard === true ? "gelbrot" : d?.redCard === true ? "rot" : d?.yellowCard === true ? "gelb" : "sonst";
    const label = KIND[kind] || clean(d?.type?.text, 30);
    if (!label) continue;
    const player = clean(d?.athletesInvolved?.[0]?.displayName ?? d?.athletesInvolved?.[0]?.shortName, 40) || undefined, sec = typeof d?.clock?.value === "number" && Number.isFinite(d.clock.value) && d.clock.value >= 0 ? Math.round(d.clock.value) : null;
    out.push({ min, sec, side, kind, label, player, ...(d?.shootout === true ? { shootout: true } : {}) });
  }
  return out;
}
type Fmt = "pct" | "frac" | "num";
const STATS: Record<"soccer" | "basketball" | "hockey", [string, string, Fmt][]> = {
  soccer: [["possessionPct", "Ballbesitz", "pct"], ["totalShots", "Schüsse", "num"], ["shotsOnTarget", "Schüsse aufs Tor", "num"], ["wonCorners", "Ecken", "num"], ["foulsCommitted", "Fouls", "num"]],
  basketball: [["fieldGoalPct", "Wurfquote", "pct"], ["threePointPct", "Dreierquote", "pct"], ["freeThrowPct", "Freiwurfquote", "pct"], ["rebounds", "Rebounds", "num"], ["assists", "Assists", "num"]],
  hockey: [["saves", "Paraden", "num"], ["savePct", "Fangquote", "frac"]],
};
const de = (n: number, digits: number) => n.toLocaleString("de-DE", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
/** Mannschaftsstatistik beider Seiten. Ein Wert erscheint nur, wenn ihn die Quelle für beide Mannschaften liefert. */
export function parseStats(h: any, a: any, sport: "soccer" | "basketball" | "hockey"): TeamStat[] {
  const val = (c: any, name: string): number | undefined => {
    const s = Array.isArray(c?.statistics) ? c.statistics.find((x: any) => x?.name === name) : undefined, raw = clean(s?.displayValue, 12);
    if (!/^-?\d*\.?\d+$/.test(raw)) return undefined;
    const n = Number(raw); return Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const out: TeamStat[] = [];
  for (const [key, label, fmt] of STATS[sport]) {
    const hv = val(h, key), av = val(a, key);
    if (hv === undefined || av === undefined) continue;
    const f = (n: number) => (fmt === "pct" ? `${de(n, 1)} %` : fmt === "frac" ? `${de(n * 100, 1)} %` : de(n, 0));
    out.push({ key, label, home: f(hv), away: f(av), hv, av, ...(fmt === "num" ? {} : { pct: true }) });
  }
  return out;
}
export const parseText = clean;
