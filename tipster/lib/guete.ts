/** Modellgüte für Laien: eine Trefferquote, die man versteht, dazu Wettbewerbe mit ausgeschriebenem Namen, Flagge und Sportart. Reine Funktionen (testbar). */
import { LEAGUES } from "./leagues";
import { sportOfSlug } from "./ev";
import type { BRow } from "./bilanz";
import type { SportKey } from "./sport";
const t = (r: BRow) => Date.parse(r.kickoff);
/** Trefferquote pro Spiel: Stimmte die wahrscheinlichste Ergebnis-Auswahl des Modells (Heimsieg, Unentschieden, Auswärtssieg)?
 *  Gezählt wird jedes Spiel einmal. Zeitraum = erster und letzter Anstoß der gezählten Spiele. */
export function hitRate(rows: BRow[]): { games: number; hits: number; rate: number | null; guess: number | null; from: string | null; to: string | null } {
  const per = new Map<string, BRow>(), opts = new Map<string, Set<string>>();
  for (const r of rows) { if (r.market !== "Ergebnis" || !Number.isFinite(t(r))) continue; const c = per.get(r.fixture_id); if (!c || Number(r.model_prob) > Number(c.model_prob)) per.set(r.fixture_id, r); opts.set(r.fixture_id, (opts.get(r.fixture_id) ?? new Set()).add(r.selection)); }
  const top = [...per.values()].sort((a, b) => t(a) - t(b)), hits = top.filter((r) => r.status === "gewonnen").length;
  // Vergleich mit Raten aus den Daten selbst: pro Spiel 1 durch die Zahl der möglichen Ausgänge (Fußball drei, Basketball zwei), gemittelt.
  const guess = top.length ? top.reduce((s, r) => s + 1 / Math.max(2, opts.get(r.fixture_id)?.size ?? 3), 0) / top.length : null;
  return { games: top.length, hits, rate: top.length ? hits / top.length : null, guess, from: top[0]?.kickoff ?? null, to: top.at(-1)?.kickoff ?? null };
}
/** Bei drei möglichen Ausgängen träfe reines Raten etwa jedes dritte Spiel (Fußball). */
export const GUESS_RATE = 1 / 3;
const ISO: Record<string, string> = { Deutschland: "DE", Spanien: "ES", England: "GB-ENG", Italien: "IT", Frankreich: "FR", Niederlande: "NL", Portugal: "PT", Türkei: "TR", USA: "US", Schottland: "GB-SCT", Belgien: "BE", Österreich: "AT", Schweiz: "CH", Griechenland: "GR", Dänemark: "DK", Schweden: "SE", Norwegen: "NO", Brasilien: "BR", Argentinien: "AR", Mexiko: "MX" };
/** Flagge als Emoji. England und Schottland haben eigene Flaggen (Unterflaggen), sonst Regionalbuchstaben. International: Weltkugel. Unbekannt: leer. */
export function flagOf(country: string): string {
  if (country === "International") return "🌍";
  const c = ISO[country]; if (!c) return "";
  if (c.startsWith("GB-")) { const sub = c.slice(3).toLowerCase(); return String.fromCodePoint(0x1f3f4, ...[..."gb" + sub].map((ch) => 0xe0000 + ch.charCodeAt(0)), 0xe007f); }
  return String.fromCodePoint(...[...c].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}
/** Ausgeschriebener Wettbewerb zu einem Kürzel aus der Datenbank (zum Beispiel "eng.1" → Premier League, England). Unbekannte Kürzel bleiben erkennbar stehen. */
export function leagueInfo(slug: string): { name: string; country: string; flag: string; sport: SportKey } {
  const l = LEAGUES.find((x) => x.slug === slug), sport = sportOfSlug(slug);
  if (!l) return { name: slug || "Unbekannter Wettbewerb", country: "", flag: "", sport };
  const country = l.country === "Eishockey" || l.country === "Basketball" ? "USA und Kanada" : l.country;
  return { name: l.name, country, flag: l.country === "Eishockey" || l.country === "Basketball" ? "" : flagOf(l.country), sport };
}
