// Live-Stand eines Spiels: reine Hilfsfunktionen (ohne Netzwerk), damit sie testbar sind.
export type LiveState = { id: string; state: "pre" | "in" | "post"; clock?: string; homeScore?: number; awayScore?: number; fetchedAt?: string;
  /** Zusatz der Quelle, falls geliefert: Abschnitt (Viertel, Drittel, Halbzeit), Statusname, Kurztext, Abschnittsergebnisse, letzte Änderung */
  period?: number; sname?: string; detail?: string; lines?: { home: number[]; away: number[] }; last?: string; won?: "home" | "away" | null };
type LiveEvent = { min: string; kind: string; label: string; player?: string; shootout?: boolean };
/** Letzte wichtige Änderung eines Fußballspiels als kurzer Text ("66' Tor · Ouattara"). Karten außer Rot und das Elfmeterschießen zählen nicht. */
export function lastNote(events: LiveEvent[] | undefined): string | undefined {
  const e = (events ?? []).filter((x) => !x.shootout && x.kind !== "gelb" && x.kind !== "sonst").at(-1);
  return e ? `${e.min} ${e.label}${e.player ? ` · ${e.player}` : ""}` : undefined;
}
export type LiveItem = { id: string; kickoff: string };
/** Spiel-ID wie "eng.1:123456". Nur diese Form darf zum Datenanbieter durchgereicht werden. */
export const LIVE_ID = /^[a-z0-9._-]{1,40}:\d{4,12}$/i;
export const MAX_LIVE_ITEMS = 30;
export const LIVE_INTERVAL_MS = 15000;
const day = 86400e3;
/** Aus "id|kickoff,id|kickoff" geprüfte Einträge. Ungültige Einträge werden verworfen, nicht repariert. */
export function parseLiveItems(raw: string | null, nowMs = Date.now()): LiveItem[] {
  if (!raw) return [];
  const seen = new Set<string>(), out: LiveItem[] = [];
  for (const part of raw.split(",").slice(0, MAX_LIVE_ITEMS)) {
    const [id = "", kickoff = ""] = part.split("|");
    const t = Date.parse(kickoff);
    if (!LIVE_ID.test(id) || !Number.isFinite(t) || Math.abs(t - nowMs) > 3 * day || seen.has(id)) continue;
    seen.add(id); out.push({ id, kickoff });
  }
  return out;
}
/** Soll die Seite diesen Spielstand selbst aktualisieren? Läuft das Spiel, oder müsste es laut Plan gerade laufen (5 Min vor Anpfiff bis 3 Std danach). */
export function shouldPoll(state: LiveState["state"], kickoff: string, nowMs = Date.now()): boolean {
  if (state === "in") return true;
  const t = Date.parse(kickoff);
  return state === "pre" && Number.isFinite(t) && nowMs >= t - 5 * 60e3 && nowMs <= t + 3 * 3600e3;
}
type LiveSource = { id: string; state: "pre" | "in" | "post"; clock?: string; homeScore?: number; awayScore?: number; period?: number; sname?: string; detail?: string; lines?: { home: number[]; away: number[] }; events?: LiveEvent[]; result?: string; won?: "home" | "away" | null };
export const liveFrom = (m: LiveSource): LiveState =>
  ({ id: m.id, state: m.state, clock: m.clock, homeScore: m.homeScore, awayScore: m.awayScore, period: m.period, sname: m.sname, detail: m.detail, lines: m.lines, last: m.result ?? lastNote(m.events), ...(m.won !== undefined ? { won: m.won } : {}) });
/** Die Tage, an denen ein Spiel in der Tageslisten-Quelle stehen kann: Anstoßtag und der Tag davor (Zeitzonen-Unterschied). */
export const liveDates = (kickoff: string): string[] => {
  const t = Date.parse(kickoff), f = (ms: number) => new Date(ms).toISOString().slice(0, 10).replaceAll("-", "");
  return Number.isFinite(t) ? [f(t), f(t - day)] : [];
};

export type DayResult = { matches: LiveSource[]; fetchedAt: string } | null;
export type LiveResult = { items: LiveState[]; missing: string[]; failed: string[] };
/** Sucht jedes Spiel in der Tagesliste (Anstoßtag, dann Vortag). Jedes gefundene Spiel trägt den Abrufzeitpunkt seiner Quelle; nicht gefundene und fehlgeschlagene stehen getrennt in missing/failed. */
export async function resolveLive(items: LiveItem[], known: Set<string>, fetchDay: (slug: string, date: string) => Promise<DayResult>): Promise<LiveResult> {
  const cache = new Map<string, Promise<DayResult>>();
  const day = (slug: string, d: string) => { const k = `${slug}/${d}`; if (!cache.has(k)) cache.set(k, fetchDay(slug, d).catch(() => null)); return cache.get(k)!; };
  const out: LiveState[] = [], missing: string[] = [], failed: string[] = [];
  await Promise.all(items.map(async (it) => {
    const slug = it.id.split(":")[0];
    if (!known.has(slug)) { missing.push(it.id); return; }
    let err = false;
    for (const d of liveDates(it.kickoff)) {
      const r = await day(slug, d);
      if (!r) { err = true; continue; }
      const m = r.matches.find((x) => x.id === it.id);
      if (m) { out.push({ ...liveFrom(m), fetchedAt: r.fetchedAt }); return; }
    }
    (err ? failed : missing).push(it.id);
  }));
  return { items: out, missing, failed };
}

/** Auswahl für die nächste Live-Abfrage. Bis zur Obergrenze alle Spiele auf einmal; darüber kommen sie reihum dran, damit kein Spiel ohne Aktualisierung bleibt. */
export function nextBatch<T>(all: T[], from: number, size = MAX_LIVE_ITEMS): { batch: T[]; next: number } {
  const n = all.length;
  if (n <= size) return { batch: all, next: 0 };
  const start = ((from % n) + n) % n;
  return { batch: Array.from({ length: size }, (_, i) => all[(start + i) % n]), next: (start + size) % n };
}
