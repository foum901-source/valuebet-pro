// "Was habe ich verpasst?": vergleicht den Stand beim letzten Besuch mit dem jetzigen. Nur beobachtete Änderungen, keine Deutung.
import type { EvState } from "./sport";
export type Seen = { at: string; state: EvState; a: number | null; b: number | null; n: number };
export type Now = { state: EvState; a: number | null; b: number | null; names: [string, string]; /** Ergebnis in Worten der Quelle (Kämpfe, Tennis) */ note?: string; /** Zusatz zum Endstand laut Quelle: "n. V.", "n. E.", "n. P." */ end?: string; events?: { min: string; label: string; player?: string; side?: "home" | "away" | null; shootout?: boolean }[] };
export type Change = { t: string; text: string; kind: "ereignis" | "stand" | "status" | "korrektur" };
export const SEEN_KEY = "tp_seen", MAX_SEEN = 150;
const sc = (a: number | null, b: number | null) => (a == null || b == null ? "kein Stand" : `${a}:${b}`);
const STATE: Record<EvState, string> = { pre: "noch nicht begonnen", live: "läuft", pause: "Pause", post: "beendet", verlegt: "verlegt", abgesagt: "abgesagt" };
/** Änderungen seit dem letzten Besuch. Ohne früheren Besuch gibt es keine (dann zeigt die Seite eine kurze Zusammenfassung des jetzigen Stands). */
export function changesSince(prev: Seen | null, cur: Now): Change[] {
  if (!prev) return [];
  const out: Change[] = [], evs = cur.events ?? [];
  // Neue Ereignisse der Quelle (Tore, Karten) seit dem letzten Besuch, in Reihenfolge der Quelle.
  for (const e of evs.slice(Math.min(prev.n, evs.length))) out.push({ t: e.min, kind: "ereignis", text: `${e.label}${e.side ? ` ${cur.names[e.side === "home" ? 0 : 1]}` : ""}${e.player ? ` · ${e.player}` : ""}` });
  const was = prev.a != null && prev.b != null, is = cur.a != null && cur.b != null;
  if (was && is && (cur.a! < prev.a! || cur.b! < prev.b!)) out.push({ t: "", kind: "korrektur", text: `Korrektur der Quelle: Stand von ${sc(prev.a, prev.b)} auf ${sc(cur.a, cur.b)} geändert (ein Treffer wurde zurückgenommen).` });
  else if (is && (prev.a !== cur.a || prev.b !== cur.b) && !out.some((c) => c.kind === "ereignis")) out.push({ t: "", kind: "stand", text: was ? `Stand von ${sc(prev.a, prev.b)} auf ${sc(cur.a, cur.b)}` : `Stand jetzt ${sc(cur.a, cur.b)}` });
  if (prev.state !== cur.state) out.push({ t: "", kind: "status", text: cur.state === "post" ? `Beendet${is ? ` · Endstand ${sc(cur.a, cur.b)}` : ""}` : `Status: ${STATE[cur.state]} (vorher ${STATE[prev.state]})` });
  return out;
}
/** Kurze belegte Zusammenfassung für den ersten Besuch. */
export function firstSummary(cur: Now): string {
  const [x, y] = cur.names, has = cur.a != null && cur.b != null;
  if (cur.state === "pre") return "Noch nicht begonnen.";
  if (cur.state === "verlegt" || cur.state === "abgesagt") return `Das Event wurde ${STATE[cur.state]}.`;
  if (!has && cur.note) return `${cur.state === "post" ? "Beendet" : "Läuft"} · ${cur.note}.`;
  if (!has) return `Das Event ${STATE[cur.state] === "beendet" ? "ist beendet" : STATE[cur.state] === "Pause" ? "ist in der Pause" : "läuft"}, die Quelle liefert gerade keinen Stand.`;
  // Ein Gleichstand im Endstand heißt nur dann "unentschieden", wenn die Quelle keine Entscheidung danach meldet (Elfmeter- oder Penaltyschießen).
  const post = cur.state === "post", zus = post && cur.end ? ` ${cur.end}` : "";
  const lead = cur.a! > cur.b! ? `${x} ${post ? "gewinnt" : "führt"} ${cur.a}:${cur.b}${zus}` : cur.b! > cur.a! ? `${y} ${post ? "gewinnt" : "führt"} ${cur.b}:${cur.a}${zus}` : post ? (cur.end ? `${cur.a}:${cur.b}${zus}, die Entscheidung fiel danach` : `${cur.a}:${cur.b} unentschieden`) : `${cur.a}:${cur.b} ausgeglichen`;
  const text = `${post ? "Beendet" : cur.state === "pause" ? "Pause" : "Läuft"} · ${lead}`;
  return text.endsWith(".") ? text : `${text}.`;
}
export const seenOf = (cur: Now, at: string): Seen => ({ at, state: cur.state, a: cur.a, b: cur.b, n: (cur.events ?? []).length });
export function parseSeen(raw: string | null): Record<string, Seen> {
  try {
    const v = JSON.parse(raw ?? "{}"), out: Record<string, Seen> = {};
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const num = (x: unknown) => (typeof x === "number" && Number.isSafeInteger(x) && x >= 0 ? x : null);
    for (const [id, s] of Object.entries(v as Record<string, Seen>)) {
      if (!/^[a-z0-9._:-]{1,90}$/i.test(id) || !s || typeof s.at !== "string" || !Number.isFinite(Date.parse(s.at)) || !(s.state in STATE)) continue;
      out[id] = { at: s.at, state: s.state, a: num(s.a), b: num(s.b), n: num(s.n) ?? 0 };
    }
    return out;
  } catch { return {}; }
}
/** Trägt einen Besuch ein und hält die Liste klein (älteste Einträge fallen heraus). */
export function putSeen(m: Record<string, Seen>, id: string, s: Seen): Record<string, Seen> {
  const next = { ...m, [id]: s }, ids = Object.keys(next);
  if (ids.length <= MAX_SEEN) return next;
  const keep = ids.sort((x, y) => next[y].at.localeCompare(next[x].at)).slice(0, MAX_SEEN);
  return Object.fromEntries(keep.map((k) => [k, next[k]]));
}
