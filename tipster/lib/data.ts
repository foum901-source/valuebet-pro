import { LEAGUES, scoreboard, scoreboardDay, standings, RawMatch, scoreboardDayStamped, scoreboardRange } from "./providers/espn";
import { scoreMatrix, markets, lambdas } from "./engine/poisson";
import { basketball } from "./engine/basketball";
import { fairOdds, combo } from "./engine/odds";
export { LEAGUES };
import { shiftYmd, ymdIn } from "./tz";
export type Pick = { id: string; matchId: string; market: string; pick: string; prob: number; fair: number };
export type Scorer = { team: "home" | "away"; name: string; goals: number; p: number };
export type Model = { kind?: "basketball"; neutral?: boolean; quality: "gut" | "mittel" | "niedrig"; sample: number; lh: number; la: number; picks: Pick[]; scorers: Scorer[]; ranks?: { home: number; away: number; teams: number } };
export type Match = RawMatch & { league: string; country: string; model?: Model };
export type Today = { matches: Match[]; errors: string[]; updatedAt: string };
/** Fehlertext für Menschen: Netzfehler heißen "Quelle nicht erreichbar", alles andere bleibt wörtlich (zum Beispiel "HTTP 503"). */
export const why = (e: unknown): string => { const m = e instanceof Error ? e.message : String(e ?? ""); return /fetch failed|ECONN|ENOTFOUND|EAI_AGAIN|timeout|timed out|aborted/i.test(m) ? "Quelle nicht erreichbar" : m.slice(0, 120) || "unbekannter Fehler"; };

function build(m: RawMatch, st: Awaited<ReturnType<typeof standings>>): Model | undefined {
  const h = st.find((x) => x.team === m.home), a = st.find((x) => x.team === m.away);
  if (!h || !a) return undefined;
  const avg = st.reduce((s, x) => s + x.gf, 0) / st.reduce((s, x) => s + x.gp, 0);
  if (!(avg > 0)) return undefined;
  if (LEAGUES.find((x) => x.slug === m.slug)?.sport?.startsWith("basketball")) {
    const b = basketball(h, a, avg, m.neutral === true), P = (pick: string, prob: number): Pick => ({ id: `${m.id}|Ergebnis|${pick}`, matchId: m.id, market: "Ergebnis", pick, prob, fair: fairOdds(prob) });
    return { kind: "basketball", neutral: b.neutral || undefined, quality: b.quality, sample: b.sample, lh: b.eh, la: b.ea, picks: [P("Heimsieg", b.pHome), P("Auswärtssieg", b.pAway)], scorers: [] };
  }
  const l = lambdas(h, a, avg), mk = markets(scoreMatrix(l.lh, l.la));
  const P = (market: string, pick: string, prob: number): Pick => ({ id: `${m.id}|${market}|${pick}`, matchId: m.id, market, pick, prob, fair: fairOdds(prob) });
  const picks = [P("Ergebnis", "Heimsieg", mk["1X2"].home), P("Ergebnis", "Unentschieden", mk["1X2"].draw), P("Ergebnis", "Auswärtssieg", mk["1X2"].away),
    P("Tore", "Über 2,5", mk.overUnder[2.5].over), P("Tore", "Unter 2,5", mk.overUnder[2.5].under),
    P("Beide treffen", "Ja", mk.btts.yes), P("Beide treffen", "Nein", mk.btts.no), P("Doppelte Chance", "1X", mk.doubleChance["1X"]), P("Doppelte Chance", "X2", mk.doubleChance.X2)];
  const soccer = !LEAGUES.find((x) => x.slug === m.slug)?.sport;
  const shown = soccer ? picks : picks.filter((x) => x.market === "Ergebnis");
  // Torjäger-Schätzung: Anteil des Spielers an den Teamtoren dieser Saison mal erwartete Teamtore. Ignoriert Einsatzzeit, Elfmeter und Aufstellung.
  const scorers: Scorer[] = [];
  if (m.homeTop && h.gf > 0) scorers.push({ team: "home", name: m.homeTop.name, goals: m.homeTop.goals, p: 1 - Math.exp(-l.lh * Math.min(0.6, m.homeTop.goals / h.gf)) });
  if (m.awayTop && a.gf > 0) scorers.push({ team: "away", name: m.awayTop.name, goals: m.awayTop.goals, p: 1 - Math.exp(-l.la * Math.min(0.6, m.awayTop.goals / a.gf)) });
  const ranks = h.rank !== undefined && a.rank !== undefined ? { home: h.rank, away: a.rank, teams: st.length } : undefined;
  return { quality: l.quality, sample: l.sample, lh: l.lh, la: l.la, picks: shown, scorers: soccer ? scorers : [], ranks };
}
/** Alle Spiele der nächsten Tage mit Modellrechnung. Fehlende Quellen werden gemeldet, nichts wird erfunden. */
export async function getToday(): Promise<Today> {
  const errors: string[] = [], matches: Match[] = [];
  await Promise.all(LEAGUES.map(async (lg) => {
    try {
      const ms = await scoreboard(lg.slug);
      if (!ms.length) return;
      const st = lg.cup || lg.noModel ? [] : await standings(lg.slug).catch(() => { errors.push(`${lg.name}: Tabelle nicht verfügbar`); return []; });
      ms.forEach((m) => matches.push({ ...m, league: lg.name, country: lg.country, model: build(m, st) }));
    } catch (e) { errors.push(`${lg.name}: ${why(e)}`); }
  }));
  matches.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  return { matches, errors, updatedAt: new Date().toISOString() };
}
const q = { gut: 3, mittel: 2, niedrig: 1 } as const;
/** Wahrscheinlichste Märkte (nur Spiele mit mindestens mittlerer Datenqualität, noch nicht beendet). */
export function topPicks(ms: Match[], k = 5): (Pick & { m: Match; quality: Model["quality"] })[] {
  return ms.filter((m) => m.state === "pre" && m.model && m.model.kind !== "basketball" && q[m.model.quality] >= 2)
    .flatMap((m) => m.model!.picks.map((p) => ({ ...p, m, quality: m.model!.quality })))
    .filter((p) => p.market !== "Doppelte Chance" && p.prob >= 0.55 && p.prob < 0.9).sort((a, b) => b.prob - a.prob)
    .filter((p, i, arr) => arr.findIndex((x) => x.matchId === p.matchId) === i).slice(0, k);
}
export function topCombos(picks: ReturnType<typeof topPicks>, size = 3, k = 3) {
  const out = [];
  for (let s = 0; s + size <= picks.length && out.length < k; s++) {
    const legs = picks.slice(s, s + size);
    out.push({ legs, ...combo(legs.map((l) => ({ p: l.prob, odds: l.fair }))) });
  }
  return out;
}
export const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });

/** Eine Liga über bis zu 30 Tage (ein Abruf pro Tag, 10 Minuten zwischengespeichert). */
export async function getLeague(slug: string, days = 14, from = 0): Promise<{ matches: Match[]; error?: string; failedDays?: number; updatedAt: string }> {
  const lg = LEAGUES.find((l) => l.slug === slug);
  if (!lg) return { matches: [], error: "Liga unbekannt", updatedAt: new Date().toISOString() };
  try {
    const { matches: ms, failedDays } = await scoreboardRange(slug, days, from);
    const st = lg.cup || lg.noModel ? [] : await standings(slug).catch(() => []);
    const matches = ms.map((m) => ({ ...m, league: lg.name, country: lg.country, model: build(m, st) })).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
    return { matches, failedDays: failedDays || undefined, updatedAt: ms.map((m) => m.asOf).filter((x): x is string => !!x).sort()[0] ?? new Date().toISOString() };
  } catch (e) { return { matches: [], error: why(e), updatedAt: new Date().toISOString() }; }
}

/** Alle Ligen an einem einzelnen Tag (YYYYMMDD). Ein Abruf pro Liga, 10 Minuten zwischengespeichert. */
export async function getDay(date: string): Promise<Today> {
  const errors: string[] = [], matches: Match[] = [], stamps: string[] = [];
  await Promise.all(LEAGUES.map(async (lg) => {
    try {
      const r = await scoreboardDayStamped(lg.slug, date), ms = r.matches.map((m) => ({ ...m, asOf: m.asOf ?? r.fetchedAt }));
      if (!ms.length) return;
      stamps.push(r.fetchedAt);
      const st = lg.cup || lg.noModel ? [] : await standings(lg.slug).catch(() => []);
      ms.forEach((m) => matches.push({ ...m, league: lg.name, country: lg.country, model: build(m, st) }));
    } catch (e) { errors.push(`${lg.name}: ${why(e)}`); }
  }));
  matches.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  // updatedAt ist die älteste echte Abrufzeit der gezeigten Wettbewerbe, nicht der Zeitpunkt des Seitenaufbaus.
  return { matches, errors, updatedAt: stamps.sort()[0] ?? new Date().toISOString() };
}

/** Alle Ligen an einem Kalendertag in der Zeitzone der Person. Holt die Nachbartage dazu und behält nur Spiele, deren Anpfiff in dieser Zeitzone auf den Tag fällt. */
export async function getLocalDay(date: string, tz: string): Promise<Today> {
  const parts = await Promise.all([shiftYmd(date, -1), date, shiftYmd(date, 1)].map((d) => getDay(d)));
  const seen = new Set<string>(), matches = parts.flatMap((p) => p.matches).filter((m) => ymdIn(new Date(m.kickoff), tz) === date && !seen.has(m.id) && !!seen.add(m.id));
  matches.sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  return { matches, errors: [...new Set(parts.flatMap((p) => p.errors))], updatedAt: parts.map((p) => p.updatedAt).sort()[0] ?? new Date().toISOString() };
}

/** Ein einzelnes Spiel (Id "liga:nummer") an einem Tag (YYYYMMDD) mit Modellrechnung. */
export async function getMatch(id: string, date: string): Promise<Match | null> {
  const slug = id.split(":")[0], lg = LEAGUES.find((l) => l.slug === slug);
  if (!lg || !/^\d{8}$/.test(date)) return null;
  const prev = new Date(Date.UTC(+date.slice(0, 4), +date.slice(4, 6) - 1, +date.slice(6, 8)) - 864e5).toISOString().slice(0, 10).replaceAll("-", "");
  const pick = async (d: string) => { const r = await scoreboardDayStamped(slug, d), hit = r.matches.find((x) => x.id === id); return hit ? { ...hit, asOf: hit.asOf ?? r.fetchedAt } : undefined; };
  const m = (await pick(date)) ?? (await pick(prev).catch(() => undefined));
  if (!m) return null;
  const st = lg.cup || lg.noModel ? [] : await standings(slug).catch(() => []);
  return { ...m, league: lg.name, country: lg.country, model: build(m, st) };
}
export function describeMatch(m: Match): string {
  const L = [`SPIEL: ${m.home} – ${m.away} (${m.league}), Anpfiff ${m.kickoff.slice(0, 10)} ${timeOf(m.kickoff)} Uhr (Berlin), Status: ${m.state === "pre" ? "noch nicht gestartet" : m.state === "in" ? `läuft (${m.clock})` : "beendet"}${m.state !== "pre" ? `, Stand ${m.homeScore}:${m.awayScore}` : ""}`];
  if (m.model) {
    const md = m.model, g = (k: string) => ((md.picks.find((p) => p.pick === k)?.prob ?? 0) * 100).toFixed(0);
    if (md.kind === "basketball") {
      L.push(`MODELL (Basketball aus Saison-Punkteschnitt, GESCHÄTZT, nicht validiert): erwartete Punkte ${md.lh.toFixed(1)} : ${md.la.toFixed(1)}, Datenqualität ${md.quality}`);
      L.push(`Sieg Heim ${g("Heimsieg")} %, Sieg Auswärts ${g("Auswärtssieg")} % (kein Unentschieden)`);
    } else {
      L.push(`MODELL (Poisson aus Tabellenwerten, GESCHÄTZT): erwartete Tore ${md.lh.toFixed(2)} : ${md.la.toFixed(2)}, Datenqualität ${md.quality}`);
      L.push(`Sieg Heim ${g("Heimsieg")} %, Remis ${g("Unentschieden")} %, Sieg Auswärts ${g("Auswärtssieg")} %`);
    }
    md.picks.filter((p) => p.market !== "Ergebnis").forEach((p) => L.push(`${p.market} ${p.pick}: ${(p.prob * 100).toFixed(0)} %`));
    md.scorers.forEach((x) => L.push(`Torjäger-Schätzung: ${x.name} (${x.goals} Saisontore) ${(x.p * 100).toFixed(0)} %`));
  } else L.push("MODELL: für dieses Spiel nicht verfügbar (keine Tabellenwerte).");
  L.push("NICHT VORHANDEN: Aufstellung, Verletzungen, Rückennummern, Form der letzten Spiele, Ecken, Karten, Quoten.");
  return L.join("\n");
}

/** Spieltag (JJJJMMTT, UTC) aus einem Hinweis des Geräts, nur innerhalb des unterstützten Spielplans (gestern bis 31 Tage voraus). Sonst null. */
export function actionDay(hint: unknown, nowMs = Date.now()): string | null {
  if (typeof hint !== "string" || !/^\d{8}$/.test(hint)) return null;
  const ms = Date.UTC(+hint.slice(0, 4), +hint.slice(4, 6) - 1, +hint.slice(6, 8));
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10).replaceAll("-", "") !== hint) return null;
  const today = Date.UTC(new Date(nowMs).getUTCFullYear(), new Date(nowMs).getUTCMonth(), new Date(nowMs).getUTCDate());
  return ms >= today - 864e5 && ms <= today + 31 * 864e5 ? hint : null;
}
/** Findet ein Spiel für eine Aktion (Tipp, Glocke). Der Tag kommt als Hinweis vom Gerät, das Spiel selbst und seine Anstoßzeit immer aus der Quelle.
 *  Ohne gültigen Hinweis: die nächsten Tage (getToday). So funktionieren Tipp und Glocke auch für Spiele in 7, 14 oder 30 Tagen. */
/** Fehler, wenn die Quelle nicht antwortet (statt "Spiel nicht gefunden"): Die Schnittstelle meldet dann 503 statt "nur vor Anpfiff". */
export class SourceDown extends Error { constructor() { super("Quelle nicht erreichbar"); } }
export async function findMatchForAction(id: string, dayHint: unknown, nowMs = Date.now()): Promise<Match | null> {
  const day = actionDay(dayHint, nowMs);
  let failed = false;
  const tryGet = async (d: string) => { try { return await getMatch(id, d); } catch { failed = true; return null; } };
  if (day) {
    const next = new Date(Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8)) + 864e5).toISOString().slice(0, 10).replaceAll("-", "");
    // getMatch prüft den Tag und den Vortag; der Folgetag deckt Zeitzonen ab, in denen der lokale Tag nach UTC beginnt.
    const m = (await tryGet(day)) ?? (await tryGet(next));
    if (m) return m;
  }
  const t = await getToday().catch(() => { failed = true; return null; });
  const m = t?.matches.find((x) => x.id === id) ?? null;
  const name = LEAGUES.find((l) => l.slug === id.split(":")[0])?.name;
  if (!m && (failed || (!!name && (t?.errors ?? []).some((e) => e.startsWith(`${name}:`) && !/Tabelle/.test(e))))) throw new SourceDown();
  return m;
}
