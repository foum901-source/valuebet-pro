// Nachrichten: Dubletten entfernen, Aufmacher wählen, Meldung einer Partie zuordnen. Reine Funktionen. Texte werden weder verändert noch erfunden.
const key = (s: string) => s.toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
/** Gleiche Adresse oder gleiche Überschrift (auch von zwei Quellen) erscheint nur einmal. Die zuerst gelistete Meldung bleibt. */
export function dedupeNews<T extends { url: string; headline: string }>(items: T[]): T[] {
  const urls = new Set<string>(), heads = new Set<string>(), out: T[] = [];
  for (const n of items) { const u = n.url.split(/[?#]/)[0].replace(/\/+$/, ""), h = key(n.headline); if (!h || urls.has(u) || heads.has(h)) continue; urls.add(u); heads.add(h); out.push(n); }
  return out;
}
/** Aufmacher: die erste (neueste) Meldung mit Bild, ohne Bild die erste Meldung. Das ist eine feste Regel und keine redaktionelle Gewichtung. */
export function pickLead<T extends { image?: string }>(items: T[]): { lead: T | null; rest: T[] } {
  const lead = items.find((n) => n.image) ?? items[0] ?? null;
  return { lead, rest: items.filter((n) => n !== lead) };
}
/** state ist der Zustand, wie die App ihn zeigt (verlegte und abgesagte Spiele sind eigene Zustände, nie "beendet"). */
export type TeamRef = { id: string; home: string; away: string; kickoff: string; state: "pre" | "live" | "pause" | "post" | "verlegt" | "abgesagt"; href: string };
// Wörter, bei denen die Meldung wahrscheinlich nicht die erste Mannschaft der Männer meint: dann wird nichts verknüpft.
const ANDERES_TEAM = /^(frauen|damen|women|womens|juniorinnen|junioren|jugend|nachwuchs|amateure|reserve|ii|u1[5-9]|u2[0-3])$/;
// Namensteile, die viele Vereine tragen oder die in Überschriften etwas anderes meinen können.
const STOP = new Set(["sport", "sporting", "sportclub", "sportverein", "club", "verein", "united", "city", "town", "athletic", "atletico", "racing", "olympique", "olympia", "royal", "union", "eintracht", "borussia", "fortuna", "dynamo", "viktoria", "kickers", "rovers", "wanderers", "county", "stade", "calcio", "deportivo", "inter", "national", "academy", "women", "frauen"]);
/** Eindeutige Namensteile je Verein: mindestens 5 Zeichen, kein Allerweltswort und nur, wenn sie zu genau einem Verein der Liste gehören. */
export function teamTokens(teams: string[]): Map<string, string> {
  const owner = new Map<string, string | null>();
  for (const t of new Set(teams)) for (const w of new Set(key(t).split(" "))) { if (w.length < 5 || STOP.has(w) || /^\d+$/.test(w)) continue; owner.set(w, owner.has(w) && owner.get(w) !== t ? null : t); }
  const out = new Map<string, string>();
  for (const [w, t] of owner) if (t) out.set(w, t);
  return out;
}
/** Höchster Abstand zwischen Veröffentlichung und Anstoß, bis zu dem eine Partie verknüpft wird. Ältere oder fernere Partien haben mit der Meldung wahrscheinlich nichts zu tun. */
export const NEWS_WINDOW_H = 36;
/** Partie zu einer Meldung. Die Überschrift muss einen eindeutig erkennbaren Verein nennen. Bei zwei erkannten Vereinen zählt nur ihre gemeinsame Partie.
 *  Gewählt wird die Partie dieses Vereins, deren Anstoß am nächsten an der Veröffentlichung liegt (Spielbericht: das beendete Spiel, Aufstellung: das kommende),
 *  und nur, wenn dieser Abstand höchstens 36 Stunden beträgt. Ein laufendes Spiel geht nur innerhalb dieses Fensters vor. Ohne gültige Veröffentlichungszeit und im Zweifel: keine Zuordnung. */
export function matchFor(headline: string, published: string, matches: TeamRef[], tokens: Map<string, string>): TeamRef | null {
  const teams = new Set<string>(), words = key(headline).split(" ");
  if (words.some((w) => ANDERES_TEAM.test(w))) return null;
  for (const w of words) { const t = tokens.get(w); if (t) teams.add(t); }
  if (!teams.size || teams.size > 2) return null;
  const [a, b] = [...teams], pub = Date.parse(published);
  if (!Number.isFinite(pub)) return null;
  const dist = (m: TeamRef) => Math.abs(Date.parse(m.kickoff) - pub);
  const mine = matches.filter((m) => (b ? (m.home === a && m.away === b) || (m.home === b && m.away === a) : m.home === a || m.away === a)).filter((m) => dist(m) <= NEWS_WINDOW_H * 3600e3);
  if (!mine.length) return null;
  return mine.find((m) => m.state === "live" || m.state === "pause") ?? [...mine].sort((x, y) => dist(x) - dist(y))[0];
}
