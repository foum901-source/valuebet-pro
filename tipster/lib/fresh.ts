// Frische Stände für laufende Spiele auf dem Server (10 s geteilt zwischengespeichert), damit die erste Ansicht nicht den bis zu 10 Minuten alten Tagesstand zeigt.
import type { Match } from "./data";
import { LEAGUES, scoreboardDayLive } from "./providers/espn";
import { liveDates } from "./live";
import { liveCandidates } from "./liveList";
export type Freshened = { matches: Match[]; at: Map<string, string>; down: boolean };
/** Ersetzt bei laufenden (oder laut Plan laufenden) Spielen den Stand samt Verlauf und Statistik durch den frischen Abruf. Spiele ohne frischen Stand bleiben unverändert; nichts wird erfunden. */
export async function freshen(all: Match[], nowMs = Date.now()): Promise<Freshened> {
  const cand = liveCandidates(all, nowMs), known = new Set(LEAGUES.map((l) => l.slug)), cache = new Map<string, Promise<Awaited<ReturnType<typeof scoreboardDayLive>> | null>>(), at = new Map<string, string>(), fresh = new Map<string, Match>();
  const day = (slug: string, d: string) => { const k = `${slug}/${d}`; if (!cache.has(k)) cache.set(k, scoreboardDayLive(slug, d).catch(() => null)); return cache.get(k)!; };
  let failed = 0;
  await Promise.all(cand.map(async (m) => {
    if (!known.has(m.slug)) return;
    let err = false;
    for (const d of liveDates(m.kickoff)) {
      const r = await day(m.slug, d);
      if (!r) { err = true; continue; }
      const f = r.matches.find((x) => x.id === m.id);
      // Der frische Abruf ersetzt Stand, Verlauf und Statistik gemeinsam. Liefert er keinen vollständigen Stand, bleibt der alte stehen und bekommt keine neue Abrufzeit.
      if (f) { const solo = /^(mma|boxing)\//.test(LEAGUES.find((l) => l.slug === m.slug)?.sport ?? ""); // Kämpfe haben keinen Zahlenstand: der frische Abruf gilt trotzdem
        const pair = f.homeScore !== undefined && f.awayScore !== undefined, keep = f.state !== "pre" && !pair && !solo; fresh.set(m.id, keep ? { ...m, ...f, homeScore: m.homeScore, awayScore: m.awayScore, asOf: m.asOf } : { ...m, ...f, asOf: f.asOf ?? r.fetchedAt }); if (!keep) at.set(m.id, f.asOf ?? r.fetchedAt); return; }
    }
    if (err) failed++;
  }));
  return { matches: all.map((m) => fresh.get(m.id) ?? m), at, down: cand.length > 0 && failed === cand.length };
}
