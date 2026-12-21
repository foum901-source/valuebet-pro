// Übersetzt echte Anbieterdaten (ESPN, OpenLigaDB) in das gemeinsame Event-Modell. Rein und ohne Netz, wird auf dem Server und im Browser benutzt.
import { LEAGUES } from "./leagues";
import { matchHref } from "./matchLink";
import { lastNote } from "./live";
import type { Ev, EvState, SportKey } from "./sport";
import type { Period, TeamResult } from "./result";
export const sportOfSlug = (slug: string): SportKey => { const s = LEAGUES.find((l) => l.slug === slug)?.sport ?? "soccer"; return s.startsWith("hockey") ? "eishockey" : s.startsWith("basketball") ? "basketball" : s.startsWith("mma/") ? "mma" : s.startsWith("boxing") ? "boxen" : s.startsWith("tennis/") ? "tennis" : s.startsWith("esports") ? "esport" : "fussball"; };
/** Name der Datenquelle eines Wettbewerbs für die Quellenangabe. */
export const sourceOf = (slug: string | undefined) => LEAGUES.find((l) => l.slug === slug)?.source ?? "ESPN";
export type RawStatus = { state: "pre" | "in" | "post"; clock?: string; period?: number; sname?: string; detail?: string; done?: boolean };
const ord = (n: number, noun: string) => `${n}. ${noun}`;
/** Abschnitt in Worten je Sportart. Basketball: 4 Viertel, danach Verlängerungen. Eishockey: 3 Drittel, danach Verlängerungen.
 *  Penaltyschießen heißt ein Abschnitt nur, wenn die Quelle es meldet (so): In den Playoffs gibt es stattdessen weitere Verlängerungen. */
export function segment(sport: SportKey, period: number | undefined, so = false): string | undefined {
  if (!period || period < 1) return undefined;
  if (sport === "basketball") return period <= 4 ? ord(period, "Viertel") : period === 5 ? "Verlängerung" : ord(period - 4, "Verlängerung");
  if (sport === "eishockey") return period <= 3 ? ord(period, "Drittel") : period === 4 ? "Verlängerung" : so ? "Penaltyschießen" : ord(period - 3, "Verlängerung");
  if (sport === "fussball") return period === 1 ? "1. Halbzeit" : period === 2 ? "2. Halbzeit" : period <= 4 ? "Verlängerung" : "Elfmeterschießen";
  if (sport === "mma" || sport === "boxen") return `Runde ${period}`;
  if (sport === "tennis") return ord(period, "Satz");
  return undefined;
}
/** Zustand, Abschnitt und Uhr aus dem Status der Quelle. Eine verstrichene Anstoßzeit allein macht nichts "live": maßgeblich ist nur, was die Quelle meldet. */
export function evStatus(sport: SportKey, s: RawStatus): { state: EvState; seg?: string; clock?: string; end?: string } {
  const n = (s.sname ?? "").toUpperCase(), d = s.detail ?? "", so = n.includes("SHOOTOUT") || /shootout|\/so\b|\bso$/i.test(d);
  if (n.includes("POSTPONED")) return { state: "verlegt" };
  if (n === "STATUS_NO_RESULT") return { state: "post", end: "Ergebnis fehlt" };
  if (n.includes("CANCEL")) return { state: "abgesagt" };
  if (n.includes("ABANDON")) return { state: "abgesagt", end: "abgebrochen" };
  if (s.state === "in") {
    const clock = s.clock && s.clock !== "0:00" && s.clock !== "0'" ? s.clock : undefined;
    if (n.includes("HALFTIME") || /^(ht|half ?time)$/i.test(d)) return { state: "pause", seg: "Halbzeit" };
    if (n.includes("END_PERIOD") || /^end of/i.test(d)) return { state: "pause", seg: segment(sport, s.period) ? `Ende ${segment(sport, s.period)}` : "Pause" };
    if (n.includes("DELAY") || n.includes("SUSPEND")) return { state: "pause", seg: "Unterbrochen" };
    // Fußball: die Minute sagt schon alles. Basketball und Eishockey: Abschnitt plus Restzeit, sofern geliefert.
    return sport === "fussball" ? { state: "live", clock: clock ?? undefined, seg: clock ? undefined : segment(sport, s.period) } : { state: "live", seg: segment(sport, s.period, so), clock };
  }
  if (s.state === "post") {
    // "Vorbei" heißt bei der Quelle nicht immer "gewertet": unterbrochene und nicht abgeschlossene Spiele sind nie "beendet".
    if (n.includes("SUSPEND") || n.includes("DELAY")) return { state: "verlegt", end: "unterbrochen" };
    if (s.done === false) return { state: "verlegt", end: "ohne Endstand" };
    // Elfmeter- oder Penaltyschießen nur bei den festen Namen der Quelle (nicht bei jeder Buchstabenfolge "PEN").
    const pen = n === "STATUS_FINAL_PEN" || n.endsWith("_PENALTIES") || so || /\bpens?\b/i.test(d);
    const end = pen ? (sport === "eishockey" ? "n. P." : "n. E.") : n.endsWith("_AET") || /\/\d?ot\b|\baet\b|overtime/i.test(d) ? "n. V." : n.includes("FORFEIT") ? "Wertung" : undefined;
    return { state: "post", end };
  }
  return { state: "pre" };
}
export type MatchLike = RawStatus & { id: string; slug: string; home: string; away: string; kickoff: string; league: string; country?: string; homeScore?: number; awayScore?: number; homeLogo?: string; awayLogo?: string; homeId?: string; awayId?: string;
  sub?: string; won?: "home" | "away" | null; result?: string; timeUnknown?: boolean; kind?: "kampf" | "tennis"; solo?: boolean; homeRecord?: string; awayRecord?: string;
  events?: { min: string; kind: string; label: string; player?: string; shootout?: boolean }[]; model?: { kind?: string; quality?: string } | null };
/** Tippspiel-Regel an einer Stelle (Oberfläche und Schnittstelle): nur Spiele mit auswertbarer Modellrechnung, nicht Eishockey, nicht Basketball, nicht bei niedriger Datenqualität. */
export const canTip = (m: { slug: string; model?: { kind?: string; quality?: string } | null }): boolean => !!m.model && m.slug !== "nhl" && m.model.kind !== "basketball" && m.model.quality !== "niedrig";
const hasScore = (st: EvState) => st === "live" || st === "pause" || st === "post";
/** logos=false ersetzt Wappen durch Monogramme (öffentliche Vorschau ohne geklärte Bildrechte). */
export function toEv(m: MatchLike, asOf: string, opt: { logos: boolean; top?: boolean } = { logos: true }): Ev {
  const sport = sportOfSlug(m.slug), st = evStatus(sport, m), sc = hasScore(st.state);
  return { id: m.id, sport, comp: m.league, slug: m.slug, country: m.country,
    a: { name: m.home, score: sc ? m.homeScore ?? null : null, logo: opt.logos ? m.homeLogo : undefined, id: m.homeId },
    b: { name: m.away, score: sc ? m.awayScore ?? null : null, logo: opt.logos ? m.awayLogo : undefined, id: m.awayId },
    ...st, kickoff: m.kickoff, timeKind: m.timeUnknown ? (m.kind === "tennis" ? "anschluss" : "unbekannt") : "bestaetigt", asOf, href: matchHref(m), note: sc ? m.result ?? lastNote(m.events) : undefined, top: opt.top || undefined, tipp: canTip(m),
    ...(m.sub ? { sub: m.sub } : {}), ...(m.solo ? { solo: true } : {}), ...(m.homeRecord || m.awayRecord ? { rec: [m.homeRecord, m.awayRecord] as [string | undefined, string | undefined] } : {}), ...(m.won !== undefined && st.state === "post" ? { won: m.won === "home" ? "a" as const : m.won === "away" ? "b" as const : null } : {}) };
}
type Fresh = RawStatus & { homeScore?: number; awayScore?: number; fetchedAt?: string; last?: string; won?: "home" | "away" | null };
/** Legt einen frischen Live-Stand über ein Event. Ein fehlender Wert überschreibt nie einen vorhandenen Stand, und nichts wird zu 0. */
export function applyLive(e: Ev, f: Fresh): Ev {
  const st = evStatus(e.sport, f), sc = hasScore(st.state);
  // Ein Stand gilt nur als Paar. Fehlt eine Seite, bleibt der alte Stand stehen und behält seine alte Abrufzeit: So entsteht kein Stand, den es nie gab, und nichts Altes wird als frisch gestempelt.
  const pair = f.homeScore !== undefined && f.awayScore !== undefined, noScore = e.sport === "mma" || e.sport === "boxen"; // Kämpfe haben keinen Zahlenstand
  const won = st.state === "post" && f.won !== undefined ? { won: f.won === "home" ? "a" as const : f.won === "away" ? "b" as const : null } : {};
  return { ...e, ...won, state: st.state, seg: st.seg, clock: st.clock, end: st.end, a: { ...e.a, score: sc ? (pair ? f.homeScore! : e.a.score) : null }, b: { ...e.b, score: sc ? (pair ? f.awayScore! : e.b.score) : null }, asOf: pair || !sc || noScore ? f.fetchedAt ?? e.asOf : e.asOf, note: f.last ?? e.note };
}
const PL: Record<SportKey, (i: number) => { label: string; kind: Period["kind"] } | null> = {
  basketball: (i) => (i < 4 ? { label: `${i + 1}. Viertel`, kind: "reg" } : { label: i === 4 ? "Verl." : `${i - 3}. Verl.`, kind: "ot" }),
  eishockey: (i) => (i < 3 ? { label: `${i + 1}. Drittel`, kind: "reg" } : i === 3 ? { label: "Verl.", kind: "ot" } : { label: `${i - 2}. Verl.`, kind: "ot" }),
  fussball: (i) => (i < 2 ? { label: `${i + 1}. Halbzeit`, kind: "reg" } : i < 4 ? { label: "Verl.", kind: "ot" } : { label: "Elfm.", kind: "so" }),
  mma: () => null, boxen: () => null, tennis: () => null, esport: () => null,
};
/** Abschnittsergebnisse der Quelle als Mannschaftsergebnis. Liefert die Quelle keine vollständigen Zeilen, gibt es keine Tabelle.
 *  shootout: Die Quelle meldet ein Penaltyschießen (Eishockey). Nur dann heißt der letzte Abschnitt nach der Verlängerung so. */
export function teamResult(sport: SportKey, lines: { home: number[]; away: number[] } | undefined, shootout = false): TeamResult | null {
  if (!lines || !lines.home.length || lines.home.length !== lines.away.length) return null;
  const periods: Period[] = [], n = lines.home.length;
  for (let i = 0; i < n; i++) { const p = sport === "eishockey" && shootout && i === n - 1 && i >= 4 ? { label: "Penalty", kind: "so" as const } : PL[sport](i); if (!p) return null; periods.push({ ...p, a: lines.home[i], b: lines.away[i] }); }
  return { kind: "team", periods };
}
/** Zustand eines Spiels, wie die App ihn zeigt (nie der rohe Wert der Quelle: dort heißt auch ein verlegtes Spiel "post"). */
export const stateOf = (m: RawStatus & { slug: string }): EvState => evStatus(sportOfSlug(m.slug), m).state;
/** Hat die Quelle für dieses Spiel ein Penaltyschießen gemeldet? */
export const hadShootout = (m: RawStatus & { slug: string }): boolean => { const st = evStatus(sportOfSlug(m.slug), m); return st.end === "n. P." || st.seg === "Penaltyschießen"; };

/** Ladefehler mit der betroffenen Sportart. Die Texte beginnen mit dem Namen des Wettbewerbs ("3. Liga: Quelle nicht erreichbar"); ohne Zuordnung gilt der Fehler für alle Sportarten. */
export type LoadError = { text: string; sport?: SportKey };
/** Fasst Ladefehler mit gleichem Grund zusammen ("3. Liga, DEL und Frauen-Bundesliga: Quelle nicht erreichbar"), damit der Hinweis kurz bleibt. Höchstens max Gruppen, der Rest wird gezählt. */
export function errorSummary(texts: string[], max = 3): string {
  const by = new Map<string, string[]>();
  for (const t of texts) { const i = t.indexOf(": "), who = i > 0 ? t.slice(0, i) : "", why = i > 0 ? t.slice(i + 2) : t; by.set(why, [...(by.get(why) ?? []), ...(who ? [who] : [])]); }
  const and = (xs: string[]) => xs.join(", ").replace(/, ([^,]*)$/, " und $1");
  const parts = [...by.entries()].map(([why, who]) => (who.length ? `${and(who)}: ${why}` : why));
  return parts.slice(0, max).join(" · ") + (parts.length > max ? ` · und ${parts.length - max} weitere` : "");
}
export const loadErrors = (errors: string[]): LoadError[] => errors.map((text) => { const l = LEAGUES.find((x) => text.startsWith(`${x.name}:`)); return l ? { text, sport: sportOfSlug(l.slug) } : { text }; });
