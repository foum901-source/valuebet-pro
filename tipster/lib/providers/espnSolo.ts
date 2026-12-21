// ESPN-Tageslisten für Einzelsportarten (V7.4): MMA (UFC, PFL) und Tennis (ATP, WTA).
// STATUS: Felder am 21.12.2026 an echten Antworten abgelesen (UFC 335 vom 12.12.2026, UFC Fight Night vom 16.01.2027 als Vorschau,
// Next Gen ATP Finals vom 09.–13.12.2026, PFL-Kalender). Nachgebaut in tests/v74-solo.test.ts.
// MMA: Ein ESPN-"event" ist ein Kampfabend, jede "competition" ein Kampf. Tennis: Ein "event" ist ein Turnier, die Spiele stehen unter groupings[].competitions[].
// Es gibt hier keine Modellrechnung und keine Tipps: Wir zeigen nur Ansetzungen, Stand und Ergebnis der Quelle.

export type SoloMatch = {
  id: string; slug: string; home: string; away: string; kickoff: string; state: "pre" | "in" | "post";
  clock?: string; period?: number; sname?: string; detail?: string; done?: boolean;
  homeScore?: number; awayScore?: number;
  /** Zusatz unter dem Wettbewerb: Kampfabend und Gewichtsklasse, Turnier und Runde */
  sub?: string;
  /** Sieger laut Quelle, nur nach Ende. null: beendet ohne Sieger (Unentschieden oder kein Ergebnis) */
  won?: "home" | "away" | null;
  /** Kurzfassung des Ergebnisses in Worten ("Hill gewinnt nach Punkten", "6:4 3:6 7:6 (7:5)") */
  result?: string;
  /** Die Quelle meldet keine feste Uhrzeit (Tennis: "im Anschluss") */
  timeUnknown?: boolean;
  kind: "kampf" | "tennis";
  venue?: string; homeRecord?: string; awayRecord?: string; homeFlag?: string; awayFlag?: string; homeRank?: number; awayRank?: number;
};

const str = (v: unknown, max = 80): string | undefined => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const flagCode = (href: unknown): string | undefined => { const m = typeof href === "string" ? href.match(/countries\/500\/([a-z]{3})\.png$/) : null; return m ? m[1].toUpperCase() : undefined; };

const WEIGHT: Record<string, string> = {
  strawweight: "Strohgewicht", flyweight: "Fliegengewicht", bantamweight: "Bantamgewicht", featherweight: "Federgewicht", lightweight: "Leichtgewicht",
  welterweight: "Weltergewicht", middleweight: "Mittelgewicht", "light heavyweight": "Halbschwergewicht", heavyweight: "Schwergewicht", "catch weight": "Catchweight",
};
/** Gewichtsklasse auf Deutsch. "W Strawweight" ist das Strohgewicht der Frauen. Unbekanntes bleibt wörtlich. */
export function weightDe(raw: unknown): string | undefined {
  const s = str(raw, 40); if (!s) return undefined;
  const w = /^w\s+/i.test(s), base = s.replace(/^w\s+/i, "").toLowerCase();
  const de = WEIGHT[base] ?? s.replace(/^w\s+/i, "");
  return w ? `${de} (Frauen)` : de;
}
/** Siegart aus den Ereignissen der Quelle ("Unofficial Winner Kotko" heißt KO/TKO). */
export function methodDe(details: unknown): string | undefined {
  const texts = (Array.isArray(details) ? details : []).map((d) => String(d?.type?.text ?? "")).join(" | ").toLowerCase();
  if (/winner kotko|winner ko\b|winner tko/.test(texts)) return "KO/TKO";
  if (/winner submission/.test(texts)) return "Aufgabe";
  if (/winner decision/.test(texts)) return "Punktentscheidung";
  if (/disqualif/.test(texts)) return "Disqualifikation";
  return undefined;
}
const lastName = (full: string) => full.split(" ").slice(-1)[0] ?? full;

/** Ein MMA-Tag (UFC, PFL): ein Eintrag je Kampf. */
export function parseFightDay(j: any, slug: string): SoloMatch[] {
  const out: SoloMatch[] = [];
  for (const ev of Array.isArray(j?.events) ? j.events : []) {
    const card = str(ev?.shortName, 40) ?? str(ev?.name, 60);
    for (const c of Array.isArray(ev?.competitions) ? ev.competitions : []) {
      const cs = Array.isArray(c?.competitors) ? c.competitors : [];
      const a = cs.find((x: any) => x?.order === 1) ?? cs[0], b = cs.find((x: any) => x?.order === 2) ?? cs[1];
      const an = str(a?.athlete?.displayName), bn = str(b?.athlete?.displayName);
      if (!c?.id || !an || !bn || a === b) continue;
      const t = c.status?.type ?? {}, state = t.state === "in" || t.state === "post" ? t.state : "pre", done = state === "post" && t.completed === true;
      const won: SoloMatch["won"] = done ? (a.winner === true ? "home" : b.winner === true ? "away" : null) : undefined;
      const rounds = num(c.format?.regulation?.periods), period = num(c.status?.period), clock = str(c.status?.displayClock, 8);
      const method = done ? methodDe(c.details) : undefined;
      let result: string | undefined;
      if (done) {
        const who = won === "home" ? lastName(an) : won === "away" ? lastName(bn) : null;
        const when = method && method !== "Punktentscheidung" && period ? ` · Runde ${period}${clock && clock !== "0:00" ? `, ${clock}` : ""}` : "";
        const texts = (Array.isArray(c.details) ? c.details : []).map((d: any) => String(d?.type?.text ?? "")).join(" ").toLowerCase();
        result = who ? `${who} gewinnt${method === "Punktentscheidung" ? " nach Punkten" : method ? ` durch ${method}` : ""}${when}` : /draw/.test(texts) ? "Unentschieden" : /no contest/.test(texts) ? "Kein Ergebnis (No Contest)" : "Sieger nicht in der Quelle";
      }
      out.push({ id: `${slug}:${c.id}`, slug, home: an, away: bn, kickoff: str(c.date, 30) ?? str(ev.date, 30) ?? "", state,
        period, clock: state === "in" ? clock : undefined, sname: str(t.name, 40), detail: str(t.detail, 60), done: state === "post" ? t.completed === true : undefined,
        sub: [card, weightDe(c.type?.abbreviation), rounds ? `${rounds} Runden` : undefined].filter(Boolean).join(" · ") || undefined,
        won, result, kind: "kampf", venue: str(c.venue?.fullName, 60),
        homeRecord: str(a.records?.[0]?.summary, 12), awayRecord: str(b.records?.[0]?.summary, 12), homeFlag: flagCode(a.athlete?.flag?.href), awayFlag: flagCode(b.athlete?.flag?.href) });
    }
  }
  return out;
}

const ROUND: Record<string, string> = {
  final: "Finale", semifinal: "Halbfinale", quarterfinal: "Viertelfinale", "round of 16": "Achtelfinale", "group stage": "Gruppenphase",
  "round 1": "1. Runde", "round 2": "2. Runde", "round 3": "3. Runde", "round 4": "4. Runde", "1st round": "1. Runde", "2nd round": "2. Runde", "3rd round": "3. Runde", "4th round": "4. Runde",
  "round of 32": "Runde der letzten 32", "round of 64": "Runde der letzten 64", "round of 128": "1. Runde", qualifying: "Qualifikation",
};
export const roundDe = (raw: unknown): string | undefined => { const s = str(raw, 40); return s ? ROUND[s.toLowerCase()] ?? (/qualif/i.test(s) ? "Qualifikation" : s) : undefined; };
type Set = { value?: number; tiebreak?: number; winner?: boolean };
/** Satzergebnisse als Text: "6:4 3:6 7:6 (7:5)". Nur vollständige Paare. */
export function setsText(a: Set[], b: Set[]): string | undefined {
  if (!a.length || a.length !== b.length) return undefined;
  const parts: string[] = [];
  for (let i = 0; i < a.length; i++) {
    const x = num(a[i]?.value), y = num(b[i]?.value); if (x === undefined || y === undefined) return undefined;
    const ta = num(a[i]?.tiebreak), tb = num(b[i]?.tiebreak);
    parts.push(`${x}:${y}${ta !== undefined && tb !== undefined ? ` (${ta}:${tb})` : ""}`);
  }
  return parts.join(" ");
}
/** Ein Tennis-Tag (ATP oder WTA): nur Einzel, ein Eintrag je Spiel. Doppel werden bewusst weggelassen (Menge). */
export function parseTennisDay(j: any, slug: string): SoloMatch[] {
  const out: SoloMatch[] = [];
  for (const ev of Array.isArray(j?.events) ? j.events : []) {
    const tour = str(ev?.name, 60);
    for (const g of Array.isArray(ev?.groupings) ? ev.groupings : []) {
      if (!/singles/.test(String(g?.grouping?.slug ?? ""))) continue;
      for (const c of Array.isArray(g?.competitions) ? g.competitions : []) {
        const cs = Array.isArray(c?.competitors) ? c.competitors : [];
        const a = cs.find((x: any) => x?.homeAway === "home") ?? cs.find((x: any) => x?.order === 1), b = cs.find((x: any) => x?.homeAway === "away") ?? cs.find((x: any) => x?.order === 2);
        const an = str(a?.athlete?.displayName), bn = str(b?.athlete?.displayName);
        if (!c?.id || !an || !bn || a === b) continue;
        const t = c.status?.type ?? {}, state = t.state === "in" || t.state === "post" ? t.state : "pre", done = state === "post" && t.completed === true;
        const la: Set[] = Array.isArray(a.linescores) ? a.linescores : [], lb: Set[] = Array.isArray(b.linescores) ? b.linescores : [];
        const setsA = la.filter((s) => s?.winner === true).length, setsB = lb.filter((s) => s?.winner === true).length;
        const scored = state !== "pre" && la.length > 0 && la.length === lb.length;
        out.push({ id: `${slug}:${c.id}`, slug, home: an, away: bn, kickoff: str(c.date, 30) ?? "", state,
          period: num(c.status?.period), sname: str(t.name, 40), detail: str(t.detail, 60), done: state === "post" ? t.completed === true : undefined,
          homeScore: scored ? setsA : undefined, awayScore: scored ? setsB : undefined,
          sub: [tour, roundDe(c.round?.displayName)].filter(Boolean).join(" · ") || undefined,
          won: done ? (a.winner === true ? "home" : b.winner === true ? "away" : null) : undefined,
          result: scored ? setsText(la, lb) : undefined, timeUnknown: c.timeValid === false ? true : undefined, kind: "tennis",
          venue: [str(c.venue?.fullName, 50), str(c.venue?.court, 30)].filter(Boolean).join(" · ") || undefined,
          homeFlag: flagCode(a.athlete?.flag?.href), awayFlag: flagCode(b.athlete?.flag?.href), homeRank: num(a.curatedRank?.current), awayRank: num(b.curatedRank?.current) });
      }
    }
  }
  return out;
}

/** Weltrangliste (ATP oder WTA). Am 21.12.2026 an der echten Antwort geprüft: rankings[0].ranks[] mit current, previous, points, athlete.displayName, citizenshipCountry. */
export type RankRow = { rank: number; prev?: number; points?: number; name: string; country?: string };
export function parseRankings(j: any, max = 100): RankRow[] {
  const ranks = Array.isArray(j?.rankings?.[0]?.ranks) ? j.rankings[0].ranks : [];
  const out: RankRow[] = [];
  for (const r of ranks) {
    const rank = num(r?.current), name = str(r?.athlete?.displayName);
    if (!rank || !name || rank > 1000) continue;
    const cc = str(r?.athlete?.citizenshipCountry, 3);
    out.push({ rank, prev: num(r?.previous), points: num(r?.points), name, country: cc && /^[A-Z]{3}$/.test(cc) ? cc : undefined });
    if (out.length >= max) break;
  }
  return out.sort((a, b) => a.rank - b.rank);
}
