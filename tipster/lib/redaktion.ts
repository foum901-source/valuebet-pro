/** Eigene Sportredaktion (V6.2): Texte entstehen in getestetem Code direkt aus strukturierten Spieldaten, ohne Sprachmodell und ohne fremde Artikel.
 *  Jeder Satz trägt seine Belege (Datenpunkte aus der Quelle). Fehlt ein Datenpunkt oder passen die Daten nicht zusammen, entfällt der Satz, es wird nichts geschätzt.
 *  Reine Funktionen (testbar). Die Uhr und die Zeitzone werden übergeben. */
import type { Match } from "./data";
import type { MatchEvent } from "./providers/espnParse";
import { sportOfSlug } from "./ev";
import { LEAGUES } from "./leagues";
import { matchHref } from "./matchLink";
import type { SportKey } from "./sport";
import { timeIn, ymdIn } from "./tz";
export type Fact = { label: string; value: string };
export type Line = { text: string; facts: Fact[] };
export type StoryKind = "bericht" | "rueckblick" | "vorschau" | "auffaellig";
export type Story = { id: string; kind: StoryKind; slug: string; league: string; sport: SportKey; href?: string; headline: string; lines: Line[]; source: string; asOf: string; at: string; weight: number };
export const KIND_LABEL: Record<StoryKind, string> = { bericht: "Spielbericht", rueckblick: "Tagesrückblick", vorschau: "Vorschau", auffaellig: "Auffällig" };
/** Pro Wettbewerb höchstens so viele Meldungen am Tag (Vorgabe von Noah, V6.2). */
export const MAX_PER_LEAGUE = 10;
const leagueName = (slug: string, fallback: string) => LEAGUES.find((l) => l.slug === slug)?.name ?? fallback;
const sourceName = (slug: string) => (LEAGUES.find((l) => l.slug === slug)?.source === "OpenLigaDB" ? "OpenLigaDB (Lizenz ODbL)" : "ESPN (Spieldaten)");
const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const unit = (s: SportKey) => (s === "basketball" ? "Punkte" : "Tore");
const unitDat = (s: SportKey) => (s === "basketball" ? "Punkten" : "Toren");
/** Unentschieden gibt es als Endstand nur im Fußball (Eishockey und Basketball entscheiden in Verlängerung oder Penaltyschießen). */
const hasDraw = (s: SportKey) => s === "fussball";
/** Zusatz der Quelle zum Endstand (ESPN: "AET", "FT-Pens", "OT", "SO"; OpenLigaDB: "n. V.", "n. P."). Groß- und Kleinschreibung zählt, damit "so" in Wörtern nicht trifft. */
const EXTRA_RE = /\bAET\b|Pens?\b|n\.\s?[VvPp]\.|\bOT\b|\bSO\b|i\.\s?E\./;
const SHOOT_RE = /Pens?\b|n\.\s?[Pp]\.|\bSO\b|i\.\s?E\./;
/** Im Elfmeter- oder Penaltyschießen entschieden: Zusatz der Quelle oder Schießen-Ereignisse im Verlauf. */
export const decidedByShootout = (m: Match) => (!!m.detail && SHOOT_RE.test(m.detail)) || !!m.events?.some((e) => e.shootout);
/** Minute als Zahl zum Sortieren ("45+2'" kommt nach "45'" und vor "46'"). */
const minuteKey = (e: MatchEvent) => { const x = /^(\d+)(?:\+(\d+))?/.exec(e.min ?? ""); return x ? +x[1] + (x[2] ? +x[2] / 100 : 0) : Number.NaN; };
const pct = (p: number) => `${Math.round(p * 100)} %`;
const dec = (x: number) => x.toFixed(1).replace(".", ",");
const minute = (e: MatchEvent) => (e.min ? `${e.min.replace(/'$/, "")}.` : "");
const GOAL: MatchEvent["kind"][] = ["tor", "elfmeter", "eigentor"];
/** Tore aus dem Spielverlauf, nur wenn sie vollständig zum Endstand passen (sonst null: lieber kein Satz als ein falscher). Ohne Elfmeterschießen. */
export function goalsOf(m: Match): MatchEvent[] | null {
  if (!num(m.homeScore) || !num(m.awayScore) || !m.events) return null;
  const g = m.events.filter((e) => GOAL.includes(e.kind) && !e.shootout && (e.side === "home" || e.side === "away"));
  // Reihenfolge nicht der Quelle überlassen: nach Spielzeit sortieren. Fehlt bei einem Tor die Zeit, gibt es keine Torfolge.
  if (g.some((e) => Number.isNaN(minuteKey(e)))) return null;
  g.sort((x, y) => minuteKey(x) - minuteKey(y));
  const h = g.filter((e) => e.side === "home").length, a = g.filter((e) => e.side === "away").length;
  return h === m.homeScore && a === m.awayScore ? g : null;
}
/** Spielbericht nach Abpfiff: Endstand, Torfolge, Platzverweise, gedrehtes Spiel. */
export function report(m: Match): Story | null {
  if (m.state !== "post" || !num(m.homeScore) || !num(m.awayScore)) return null;
  const sport = sportOfSlug(m.slug), hs = m.homeScore, as = m.awayScore, src = sourceName(m.slug), u = unit(sport);
  // Eishockey und Basketball enden nie unentschieden: Ein Gleichstand ohne Schießen heißt, die Daten sind unvollständig. Dann kein Bericht.
  if (hs === as && !hasDraw(sport) && !decidedByShootout(m)) return null;
  const end: Fact = { label: "Endstand", value: `${m.home} ${hs}:${as} ${m.away}` };
  const shoot = decidedByShootout(m), shootName = sport === "fussball" ? "Elfmeterschießen" : "Penaltyschießen";
  // Gleichstand mit Schießen ist kein Unentschieden; den Sieger nennt die Quelle hier nicht verlässlich, also wird keiner behauptet.
  const headline = hs === as ? (shoot ? `${m.home} gegen ${m.away}: ${hs}:${as}, Entscheidung im ${shootName}` : `${m.home} und ${m.away} trennen sich ${hs}:${as}`) : hs > as ? `${m.home} gewinnt ${hs}:${as} gegen ${m.away}` : `${m.away} gewinnt ${as}:${hs} bei ${m.home}`;
  const extra = m.detail && EXTRA_RE.test(m.detail) ? m.detail : undefined;
  const lines: Line[] = [{ text: `${m.home} gegen ${m.away} endete ${hs}:${as}${extra ? ` (${extra})` : ""}.`, facts: [end, ...(extra ? [{ label: "Zusatz der Quelle", value: extra }] : [])] }];
  const goals = sport === "fussball" ? goalsOf(m) : null;
  if (goals && goals.length) {
    const named = goals.filter((g) => g.player);
    if (named.length === goals.length) lines.push({ text: `Tore: ${goals.map((g) => `${g.player}${g.kind === "elfmeter" ? " (Elfmeter)" : g.kind === "eigentor" ? " (Eigentor)" : ""}${minute(g) ? ` ${minute(g)} Minute` : ""}`).join(", ")}.`, facts: goals.map((g) => ({ label: g.kind === "eigentor" ? "Eigentor" : `Tor ${g.side === "home" ? m.home : m.away}`, value: `${g.player}${minute(g) ? `, ${minute(g)} Minute` : ""}` })) });
    // Gedreht: Der Sieger lag zwischenzeitlich zurück. Bei Eigentoren ist die Zuordnung der Quelle nicht belegt, dann entfällt der Satz.
    if (hs !== as && !goals.some((g) => g.kind === "eigentor")) {
      let h = 0, a = 0, worst = 0, at: MatchEvent | null = null; const winHome = hs > as;
      for (const g of goals) { if (g.side === "home") h++; else a++; const d = winHome ? h - a : a - h; if (d < worst) { worst = d; at = g; } }
      if (worst < 0 && at) { let hh = 0, aa = 0; for (const g of goals) { if (g.side === "home") hh++; else aa++; if (g === at) break; }
        lines.push({ text: `${winHome ? m.home : m.away} lag zwischenzeitlich ${winHome ? `${hh}:${aa}` : `${aa}:${hh}`} zurück und drehte das Spiel.`, facts: [{ label: "Zwischenstand", value: `${hh}:${aa}${minute(at) ? ` nach der ${minute(at)} Minute` : ""}` }, end] }); }
    }
  }
  const reds = (m.events ?? []).filter((e) => (e.kind === "rot" || e.kind === "gelbrot") && e.player && (e.side === "home" || e.side === "away"));
  if (sport === "fussball" && reds.length) lines.push({ text: `${reds.length === 1 ? "Platzverweis" : "Platzverweise"}: ${reds.map((e) => `${e.player} (${e.side === "home" ? m.home : m.away}${minute(e) ? `, ${minute(e)} Minute` : ""}${e.kind === "gelbrot" ? ", Gelb-Rot" : ""})`).join(", ")}.`, facts: reds.map((e) => ({ label: e.kind === "gelbrot" ? "Gelb-Rote Karte" : "Rote Karte", value: `${e.player}${minute(e) ? `, ${minute(e)} Minute` : ""}` })) });
  const diff = Math.abs(hs - as), big = sport === "basketball" ? diff >= 25 : diff >= 4;
  if (big) lines.push({ text: `Mit ${diff} ${unitDat(sport)} Unterschied ist das ein deutlicher Sieg.`, facts: [end, { label: "Differenz", value: String(diff) }] });
  const weight = 10 + Math.min(diff, 6) + (hs + as) / (sport === "basketball" ? 40 : 2) + lines.length;
  return { id: `bericht:${m.id}`, kind: "bericht", slug: m.slug, league: leagueName(m.slug, m.league), sport, href: matchHref(m), headline, lines, source: src, asOf: m.asOf ?? "", at: m.kickoff, weight };
}
/** Vorschau vor Anpfiff: Anstoß, Tabellenplätze, erwartete Tore und wahrscheinlichster Ausgang laut Modell. Ohne Modellwerte keine Vorschau. */
export function preview(m: Match, tz: string): Story | null {
  if (m.state !== "pre" || !m.model) return null;
  const sport = sportOfSlug(m.slug), md = m.model, src = `${sourceName(m.slug)} und eigene Modellrechnung`;
  const start = sport === "fussball" ? "Anstoß" : "Spielbeginn";
  const lines: Line[] = [{ text: `${start} ist um ${timeIn(m.kickoff, tz)} Uhr${m.venue ? ` in ${m.venue}` : ""}.`, facts: [{ label: start, value: `${timeIn(m.kickoff, tz)} Uhr` }, ...(m.venue ? [{ label: "Spielort", value: m.venue }] : [])] }];
  if (md.ranks) lines.push({ text: `${m.home} steht auf Platz ${md.ranks.home}, ${m.away} auf Platz ${md.ranks.away} von ${md.ranks.teams}.`, facts: [{ label: `Tabellenplatz ${m.home}`, value: String(md.ranks.home) }, { label: `Tabellenplatz ${m.away}`, value: String(md.ranks.away) }, { label: "Mannschaften in der Tabelle", value: String(md.ranks.teams) }] });
  if (sport === "fussball" && num(md.lh) && num(md.la)) lines.push({ text: `Das Modell erwartet im Schnitt ${dec(md.lh)} zu ${dec(md.la)} Tore, berechnet aus den Saisontoren beider Mannschaften.`, facts: [{ label: "Erwartete Tore (Modell)", value: `${dec(md.lh)} zu ${dec(md.la)}` }, { label: "Grundlage", value: `${md.sample} Spiele pro Mannschaft` }] });
  const res = md.picks.filter((p) => p.market === "Ergebnis").sort((a, b) => b.prob - a.prob)[0];
  const say = (k: string) => (k === "Heimsieg" ? `ein Sieg von ${m.home}` : k === "Auswärtssieg" ? `ein Sieg von ${m.away}` : k === "Unentschieden" ? "ein Unentschieden" : k);
  if (res) lines.push({ text: `Am wahrscheinlichsten ist laut Modell ${say(res.pick)} (${pct(res.prob)}). Das ist eine Einschätzung aus Tabellenwerten, keine Empfehlung.`, facts: [{ label: `Modell: ${res.pick}`, value: pct(res.prob) }, { label: "Datenlage des Modells", value: md.quality }] });
  const weight = 5 + (md.ranks ? Math.max(0, 6 - Math.min(md.ranks.home, md.ranks.away)) : 0) + (res ? res.prob * 3 : 0);
  return { id: `vorschau:${m.id}`, kind: "vorschau", slug: m.slug, league: leagueName(m.slug, m.league), sport, href: matchHref(m), headline: `Vorschau: ${m.home} gegen ${m.away}`, lines, source: src, asOf: m.asOf ?? "", at: m.kickoff, weight };
}
/** Tagesrückblick je Wettbewerb ab zwei beendeten Spielen: Anzahl, Tore, Heim/Unentschieden/Auswärts, höchster Sieg. */
export function dayReview(slug: string, ms: Match[], day: string, dayName = ""): Story | null {
  const sp = sportOfSlug(slug), valid = (m: Match) => m.state === "post" && num(m.homeScore) && num(m.awayScore) && (hasDraw(sp) || m.homeScore !== m.awayScore || decidedByShootout(m));
  const own = ms.filter((m) => m.slug === slug), done = own.filter(valid), open = own.filter((m) => m.state !== "post").length, partial = own.length - done.length - open;
  if (done.length < 2) return null;
  const sport = sportOfSlug(slug), u = unit(sport), goals = done.reduce((s, m) => s + m.homeScore! + m.awayScore!, 0);
  // Gleichstand mit Schießen zählt nicht als Unentschieden und nicht als Heim- oder Auswärtssieg (Sieger nicht verlässlich in den Daten).
  const tie = done.filter((m) => m.homeScore === m.awayScore), so = tie.filter(decidedByShootout).length;
  const h = done.filter((m) => m.homeScore! > m.awayScore!).length, d = tie.length - so, a = done.length - h - tie.length;
  const top = [...done].sort((x, y) => Math.abs(y.homeScore! - y.awayScore!) - Math.abs(x.homeScore! - x.awayScore!) || (y.homeScore! + y.awayScore!) - (x.homeScore! + x.awayScore!))[0];
  const res = (m: Match) => `${m.home} ${m.homeScore}:${m.awayScore} ${m.away}`;
  const lines: Line[] = [
    { text: `${open || partial ? `${done.length} beendete Spiele (${[open ? `${open} ${open === 1 ? "weiteres steht" : "weitere stehen"} noch aus` : "", partial ? `${partial} ohne vollständiges Ergebnis` : ""].filter(Boolean).join(", ")})` : `${done.length} Spiele`}, ${goals} ${u}, im Schnitt ${dec(goals / done.length)} pro Spiel.`, facts: [...done.map((m) => ({ label: "Ergebnis", value: res(m) })), { label: "Beendete Spiele", value: String(done.length) }, ...(open ? [{ label: "Noch nicht beendet", value: String(open) }] : []), ...(partial ? [{ label: "Ohne vollständiges Ergebnis", value: String(partial) }] : []), { label: `${u} gesamt`, value: String(goals) }, { label: "Schnitt pro Spiel", value: dec(goals / done.length) }] },
    { text: `${h} ${h === 1 ? "Heimsieg" : "Heimsiege"}${hasDraw(sport) && d ? `, ${d} Unentschieden` : ""}, ${a} ${a === 1 ? "Auswärtssieg" : "Auswärtssiege"}${so ? `, ${so} im ${sport === "fussball" ? "Elfmeterschießen" : "Penaltyschießen"} entschieden` : ""}.`, facts: [{ label: "Heimsiege", value: String(h) }, ...(hasDraw(sport) && d ? [{ label: "Unentschieden", value: String(d) }] : []), { label: "Auswärtssiege", value: String(a) }, ...(so ? [{ label: "Im Schießen entschieden", value: String(so) }] : [])] },
  ];
  if (top.homeScore !== top.awayScore) lines.push({ text: `Höchster Sieg: ${res(top)}.`, facts: [{ label: "Höchster Sieg", value: res(top) }] });
  return { id: `rueckblick:${slug}:${day}`, kind: "rueckblick", slug, league: leagueName(slug, done[0].league), sport, headline: `${leagueName(slug, done[0].league)}${dayName ? ` am ${dayName}` : ""}: ${open || partial ? "Zwischenstand in Zahlen" : "der Spieltag in Zahlen"}`, lines, source: sourceName(slug), asOf: done.map((m) => m.asOf ?? "").sort().at(-1) ?? "", at: done.map((m) => m.kickoff).sort().at(-1)!, weight: 20 };
}
/** Auffällig über alle Spiele eines Tages: das torreichste Spiel (Fußball ab 6 Toren). */
export function notable(ms: Match[], day: string): Story[] {
  const out: Story[] = [];
  const soccer = ms.filter((m) => m.state === "post" && num(m.homeScore) && num(m.awayScore) && sportOfSlug(m.slug) === "fussball");
  const most = [...soccer].sort((a, b) => (b.homeScore! + b.awayScore!) - (a.homeScore! + a.awayScore!))[0];
  if (most && most.homeScore! + most.awayScore! >= 6) {
    const n = most.homeScore! + most.awayScore!, end = `${most.home} ${most.homeScore}:${most.awayScore} ${most.away}`;
    out.push({ id: `auffaellig:tore:${day}`, kind: "auffaellig", slug: most.slug, league: leagueName(most.slug, most.league), sport: "fussball", href: matchHref(most), headline: `${n} Tore: das torreichste Spiel des Tages`, lines: [{ text: `${end} war mit ${n} Toren das torreichste von ${soccer.length} beendeten Fußballspielen in unseren Daten.`, facts: [{ label: "Endstand", value: end }, { label: "Tore im Spiel", value: String(n) }, { label: "Beendete Fußballspiele", value: String(soccer.length) }] }], source: sourceName(most.slug), asOf: most.asOf ?? "", at: most.kickoff, weight: 15 });
  }
  return out;
}
/** Alle Meldungen eines Tages für die gewählten Sportarten, pro Wettbewerb höchstens MAX_PER_LEAGUE, wichtigste zuerst. */
export function buildStories(ms: Match[], o: { tz: string; nowMs: number; sports: readonly SportKey[]; slugs?: (slug: string) => boolean }): Story[] {
  const own = ms.filter((m) => o.sports.includes(sportOfSlug(m.slug)) && (!o.slugs || o.slugs(m.slug))), day = ymdIn(new Date(o.nowMs), o.tz);
  // Tagesrückblick je Wettbewerb und Kalendertag (Zeitzone der Person), nie über zwei Tage gemischt.
  const byDay = new Map<string, Match[]>(); for (const m of own) { const k = `${m.slug}|${ymdIn(new Date(m.kickoff), o.tz)}`; byDay.set(k, [...(byDay.get(k) ?? []), m]); }
  const wd = (k: string) => (k === day ? "heutigen Tag" : new Date(Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8), 12)).toLocaleDateString("de-DE", { weekday: "long", timeZone: "UTC" }));
  const soon = own.filter((m) => m.state === "pre" && Date.parse(m.kickoff) > o.nowMs && Date.parse(m.kickoff) - o.nowMs < 36 * 3600e3);
  const all: Story[] = [
    ...[...byDay.entries()].map(([k, list]) => { const [slug, d] = k.split("|"); return dayReview(slug, list, d, wd(d)); }).filter((x): x is Story => !!x),
    ...[...new Set(own.map((m) => ymdIn(new Date(m.kickoff), o.tz)))].flatMap((d) => notable(own.filter((m) => ymdIn(new Date(m.kickoff), o.tz) === d), d)),
    ...own.map(report).filter((x): x is Story => !!x),
    ...soon.map((m) => preview(m, o.tz)).filter((x): x is Story => !!x),
  ];
  const per = new Map<string, number>(), out: Story[] = [];
  for (const s of all.sort((a, b) => b.weight - a.weight || b.at.localeCompare(a.at))) { const n = per.get(s.slug) ?? 0; if (n >= MAX_PER_LEAGUE) continue; per.set(s.slug, n + 1); out.push(s); }
  return out;
}
