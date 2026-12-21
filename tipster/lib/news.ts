// Nachrichten: Dubletten entfernen, Aufmacher wählen, Meldung einer Partie zuordnen. Reine Funktionen. Texte werden weder verändert noch erfunden.
import { LEAGUES } from "./leagues";
import { SPORTS, type SportKey } from "./sport";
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

// ---------- V6.1: Nachrichten zuerst in der App ----------
/** Kurzer, stabiler Schlüssel einer Meldung für die Adresse der Leseansicht (zweimal FNV-1a, 12 Zeichen). Kein Geheimnis, nur eine Kennung. */
export function newsKey(id: string): string {
  const h = (seed: number) => { let x = seed >>> 0; for (let i = 0; i < id.length; i++) { x ^= id.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x.toString(36).padStart(7, "0").slice(-6); };
  return h(2166136261) + h(40503 ^ id.length);
}
export const isNewsKey = (v: unknown): v is string => typeof v === "string" && /^[0-9a-z]{12}$/.test(v);
/** Ein Reiter der Nachrichtenseite: deutsche Feeds einer Sportart ("de") oder die Meldungen eines Wettbewerbs von ESPN (Englisch). */
export type NewsTab = { id: string; label: string; sport: SportKey; kind: "de" | "espn"; slug?: string };
// Wettbewerbe, deren Meldungen ESPN liefert (Englisch). Der Name kommt aus der Ligenliste der App.
const ESPN_SLUGS: Record<SportKey, string[]> = { fussball: ["eng.1", "ger.1", "esp.1", "ita.1", "fra.1", "uefa.champions", "ger.2"], eishockey: ["nhl"], basketball: ["nba"], mma: ["ufc"], boxen: [], tennis: ["atp", "wta"], esport: [] };
/** Reiter je Sportart. deSports: Sportarten mit deutscher Quelle (kommt aus der Feed-Liste). Sportarten ohne jede Quelle haben keine Reiter. */
export function newsTabs(sport: SportKey, deSports: readonly SportKey[]): NewsTab[] {
  return [...(deSports.includes(sport) ? [{ id: "de", label: "Deutschland", sport, kind: "de" as const }] : []), ...ESPN_SLUGS[sport].map((slug) => ({ id: slug, label: LEAGUES.find((x) => x.slug === slug)?.name ?? slug, sport, kind: "espn" as const, slug }))];
}
/** Sportarten mit mindestens einer Nachrichtenquelle, in der festen Reihenfolge der App. */
export const newsSports = (deSports: readonly SportKey[]): SportKey[] => SPORTS.map((s) => s.key).filter((k) => newsTabs(k, deSports).length > 0);
/** Welche Sportart und welcher Reiter gelten: ausdrücklich gewählte zuerst (auch ältere Adressen mit nur "l"), sonst die erste sichtbare Sportart mit Quelle. null: keine sichtbare Sportart hat eine Quelle. */
export function pickNews(s: unknown, l: unknown, visible: readonly SportKey[], deSports: readonly SportKey[]): { sport: SportKey; tab: NewsTab } | null {
  const all = newsSports(deSports), byTab = typeof l === "string" && l !== "de" ? all.find((k) => newsTabs(k, deSports).some((t) => t.id === l)) : undefined;
  const sport = (typeof s === "string" && all.find((k) => k === s)) || byTab || visible.find((k) => all.includes(k));
  if (!sport) return null;
  const tabs = newsTabs(sport, deSports);
  return { sport, tab: tabs.find((t) => t.id === l) ?? tabs[0] };
}
/** Weitere Meldungen derselben Liste, die einen der eindeutig erkannten Vereine der geöffneten Meldung nennen. Höchstens max, ohne die Meldung selbst. */
export function relatedNews<T extends { headline: string }>(open: T, items: T[], tokens: Map<string, string>, max = 3): T[] {
  const teamsOf = (h: string) => new Set(key(h).split(" ").map((w) => tokens.get(w)).filter((x): x is string => !!x));
  const mine = teamsOf(open.headline);
  if (!mine.size) return [];
  return items.filter((n) => n !== open && [...teamsOf(n.headline)].some((t) => mine.has(t))).slice(0, max);
}
