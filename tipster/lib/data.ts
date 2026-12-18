// Datenschicht. DEMO-Daten: erfunden, nur fürs Design. Schritt 2 ersetzt sie durch echte Spiele und Quoten (Supabase).
export const IS_DEMO = true;

export type Conf = "niedrig" | "mittel" | "hoch";
export type Tip = { id: string; matchId: string; market: string; pick: string; prob: number; odds: number; conf: Conf; why: string };
export type Match = { id: string; leagueId: string; home: string; away: string; kickoff: string; tips: Tip[] };
export type League = { id: string; country: string; name: string };

export const leagues: League[] = [
  { id: "de1", country: "Deutschland", name: "Bundesliga" },
  { id: "de2", country: "Deutschland", name: "2. Bundesliga" },
  { id: "de3", country: "Deutschland", name: "3. Liga" },
  { id: "es1", country: "Spanien", name: "La Liga" },
  { id: "es2", country: "Spanien", name: "La Liga 2" },
  { id: "en1", country: "England", name: "Premier League" },
  { id: "it1", country: "Italien", name: "Serie A" },
  { id: "fr1", country: "Frankreich", name: "Ligue 1" },
  { id: "int", country: "International", name: "Champions League" },
];

let n = 0;
const t = (matchId: string, market: string, pick: string, prob: number, odds: number, conf: Conf, why: string): Tip => ({ id: `${matchId}-${n++}`, matchId, market, pick, prob, odds, conf, why });

const raw: Omit<Match, "tips">[] = [
  { id: "m1", leagueId: "de1", home: "Team A", away: "Team B", kickoff: "18:30" },
  { id: "m2", leagueId: "de1", home: "Team C", away: "Team D", kickoff: "20:30" },
  { id: "m3", leagueId: "de2", home: "Team E", away: "Team F", kickoff: "13:30" },
  { id: "m4", leagueId: "es1", home: "Team G", away: "Team H", kickoff: "21:00" },
  { id: "m5", leagueId: "en1", home: "Team I", away: "Team J", kickoff: "17:30" },
  { id: "m6", leagueId: "it1", home: "Team K", away: "Team L", kickoff: "20:45" },
  { id: "m7", leagueId: "fr1", home: "Team M", away: "Team N", kickoff: "21:00" },
  { id: "m8", leagueId: "de3", home: "Team O", away: "Team P", kickoff: "19:00" },
];

const why = "Demo-Begründung: Hier erscheint später die echte KI-Analyse mit Form, Verletzungen und Quoten.";
const tipsBy: Record<string, Tip[]> = {
  m1: [t("m1", "Ergebnis", "Heimsieg", 0.58, 1.9, "hoch", why), t("m1", "Tore", "Über 2,5", 0.64, 1.75, "mittel", why), t("m1", "Beide treffen", "Ja", 0.61, 1.7, "mittel", why)],
  m2: [t("m2", "Tore", "Über 2,5", 0.57, 1.85, "mittel", why), t("m2", "Beide treffen", "Ja", 0.6, 1.72, "mittel", why), t("m2", "Ergebnis", "Unentschieden", 0.27, 3.6, "niedrig", why)],
  m3: [t("m3", "Ergebnis", "Heimsieg", 0.49, 2.2, "mittel", why), t("m3", "Tore", "Unter 3,5", 0.7, 1.45, "hoch", why)],
  m4: [t("m4", "Ergebnis", "Heimsieg", 0.66, 1.6, "hoch", why), t("m4", "Torschütze", "Spieler X trifft", 0.48, 2.3, "mittel", why)],
  m5: [t("m5", "Beide treffen", "Ja", 0.63, 1.8, "mittel", why), t("m5", "Tore", "Über 2,5", 0.6, 1.9, "mittel", why)],
  m6: [t("m6", "Ergebnis", "Auswärtssieg", 0.41, 2.7, "niedrig", why), t("m6", "Tore", "Unter 2,5", 0.55, 1.95, "mittel", why)],
  m7: [t("m7", "Ergebnis", "Heimsieg", 0.72, 1.4, "hoch", why), t("m7", "Tore", "Über 1,5", 0.82, 1.28, "hoch", why)],
  m8: [t("m8", "Beide treffen", "Nein", 0.5, 2.1, "niedrig", why)],
};
export const matches: Match[] = raw.map((m) => ({ ...m, tips: tipsBy[m.id] ?? [] }));

export const ev = (x: Tip) => x.prob * x.odds - 1;
export const allTips = () => matches.flatMap((m) => m.tips);
export const matchOf = (id: string) => matches.find((m) => m.id === id);
export const leagueOf = (id: string) => leagues.find((l) => l.id === id);

const rank = { hoch: 3, mittel: 2, niedrig: 1 } as const;
/** Einzelwetten: höchster Value, nur ab Konfidenz „mittel“. */
export function topSingles(k = 5): Tip[] {
  return allTips().filter((x) => rank[x.conf] >= 2 && ev(x) > 0).sort((a, b) => ev(b) - ev(a)).slice(0, k);
}
/** Kombis: je 3 Tipps aus verschiedenen Spielen, sortiert nach Wahrscheinlichkeit. */
export type Combo = { legs: Tip[]; odds: number; prob: number };
export function topCombos(k = 5): Combo[] {
  const pool = allTips().filter((x) => rank[x.conf] >= 2).sort((a, b) => b.prob - a.prob);
  const out: Combo[] = [];
  for (let s = 0; s < pool.length && out.length < k; s++) {
    const legs: Tip[] = [];
    for (let i = s; i < pool.length && legs.length < 3; i++) if (!legs.some((l) => l.matchId === pool[i].matchId)) legs.push(pool[i]);
    if (legs.length < 3) break;
    out.push({ legs, odds: legs.reduce((a, l) => a * l.odds, 1), prob: legs.reduce((a, l) => a * l.prob, 1) });
  }
  return out;
}
export const longtime = [
  { title: "Deutscher Meister", pick: "Demo-Tipp", prob: 0.55, odds: 1.7 },
  { title: "Torschützenkönig Bundesliga", pick: "Demo-Tipp", prob: 0.3, odds: 3.2 },
  { title: "Absteiger", pick: "Demo-Tipp", prob: 0.4, odds: 2.4 },
];
export const newsSources = [
  { name: "Fabrizio Romano", kind: "Transfers", status: "geplant (Schritt 6)" },
  { name: "Telegram-Kanäle", kind: "Eigene Kanäle", status: "geplant (Schritt 6)" },
  { name: "Verletzungen & Aufstellungen", kind: "Web-Recherche der KI", status: "geplant (Schritt 3)" },
  { name: "Newsletter täglich", kind: "Zusammenfassung", status: "geplant (Schritt 6)" },
];
