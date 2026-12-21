// "Darüber spricht die Sportwelt": Spiele mit den meisten verschiedenen Diskussionsteilnehmern (24 Stunden) und Fragen der App zu echten Spielen.
// Fragen der App sind klar als App-Beitrag gekennzeichnet und erzeugen keine Kommentare, Likes oder Zahlen.
import { rest } from "@/lib/db";
import type { Match } from "@/lib/data";
import { matchHref } from "@/lib/matchLink";
import { sportOfSlug } from "@/lib/ev";
import { inMine, type Mine } from "@/lib/prefs";

export type Thema = { fixture: string; titel: string; liga: string; href: string; teilnehmer: number; kommentare: number; live: boolean };
export async function hotMatches(matches: Match[], hidden: Set<string> = new Set(), nowMs = Date.now()): Promise<Thema[]> {
  const since = new Date(nowMs - 24 * 3600e3).toISOString();
  const rows = await rest<{ fixture_id: string; device_id: string }[]>(`comments?fixture_id=not.is.null&hidden=eq.false&deleted_at=is.null&created_at=gte.${since}&select=fixture_id,device_id&limit=5000`).catch(() => []);
  const by = new Map<string, { people: Set<string>; n: number }>();
  for (const r of rows) { if (hidden.has(r.device_id)) continue; const x = by.get(r.fixture_id) ?? { people: new Set(), n: 0 }; x.people.add(r.device_id); x.n++; by.set(r.fixture_id, x); }
  return [...by.entries()].map(([f, x]) => { const m = matches.find((y) => y.id === f); return m ? { fixture: f, titel: `${m.home} gegen ${m.away}`, liga: m.league, href: `${matchHref(m)}#kommentare`, teilnehmer: x.people.size, kommentare: x.n, live: m.state === "in" } : null; })
    .filter((x): x is Thema => !!x).sort((a, b) => b.teilnehmer - a.teilnehmer || b.kommentare - a.kommentare).slice(0, 5);
}
export type Frage = { frage: string; titel: string; liga: string; href: string };
/** Redaktionelle Fragen zu echten Spielen aus der eigenen Sportauswahl: laufende zuerst, dann die nächsten. Wortlaut je Spielstand. */
export function appQuestions(matches: Match[], mine: Mine, nowMs = Date.now(), max = 3): Frage[] {
  const ok = matches.filter((m) => inMine(sportOfSlug(m.slug), mine) && (m.state === "in" || (m.state === "pre" && Date.parse(m.kickoff) - nowMs < 12 * 3600e3) || (m.state === "post" && nowMs - Date.parse(m.kickoff) < 6 * 3600e3)));
  const rank = (m: Match) => (m.state === "in" ? 0 : m.state === "pre" ? 1 : 2);
  return ok.sort((a, b) => rank(a) - rank(b) || a.kickoff.localeCompare(b.kickoff)).slice(0, max).map((m) => ({
    frage: m.state === "in" ? `Wie läuft es für euch: ${m.home} gegen ${m.away}?` : m.state === "pre" ? `Wer gewinnt heute: ${m.home} oder ${m.away}?` : `Wer war für euch der Beste bei ${m.home} gegen ${m.away}?`,
    titel: `${m.home} gegen ${m.away}`, liga: m.league, href: `${matchHref(m)}#kommentare`,
  }));
}
