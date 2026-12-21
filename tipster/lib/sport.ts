// Gemeinsames Event-Modell für alle sieben Sportarten (V5). Reine Funktionen ohne Netz und ohne Browser, damit sie testbar sind.
// Sportartspezifische Ergebnisformate stehen in lib/result.ts, die Zuordnung der echten Anbieterdaten in lib/ev.ts.
export type SportKey = "fussball" | "eishockey" | "basketball" | "mma" | "boxen" | "tennis" | "esport";
export const SPORTS: { key: SportKey; label: string }[] = [
  { key: "fussball", label: "Fußball" }, { key: "eishockey", label: "Eishockey" }, { key: "basketball", label: "Basketball" },
  { key: "mma", label: "MMA" }, { key: "boxen", label: "Boxen" }, { key: "tennis", label: "Tennis" }, { key: "esport", label: "E-Sport" },
];
/** Sportarten mit angebundener Datenquelle. Für alle anderen gibt es bisher nur die gekennzeichnete Demo. */
export const LIVE_SPORTS: SportKey[] = ["fussball", "eishockey", "basketball", "mma", "boxen", "tennis"];
export const isSport = (v: unknown): v is SportKey => SPORTS.some((s) => s.key === v);
export const parseSport = (v: unknown): SportKey | "alle" => (isSport(v) ? v : "alle");
export const sportLabel = (k: SportKey) => SPORTS.find((s) => s.key === k)!.label;
/** vor Beginn, läuft, Pause/Unterbrechung, beendet, verlegt, abgesagt. "Daten verzögert" ist kein Spielzustand, sondern das Alter des Stands (siehe isStale). */
export type EvState = "pre" | "live" | "pause" | "post" | "verlegt" | "abgesagt";
/** bestätigter Start, geschätzt, "im Anschluss" oder unbekannt. Nur "bestaetigt" darf als feste Uhrzeit erscheinen. */
export type TimeKind = "bestaetigt" | "geschaetzt" | "anschluss" | "unbekannt";
export type Side = { name: string; score: number | null; logo?: string; id?: string };
export type Ev = {
  id: string; sport: SportKey; comp: string; slug?: string; country?: string;
  /** Zusatz zum Wettbewerb: Gewichtsklasse, Belag, Runde, Format */
  sub?: string;
  a: Side; b: Side; state: EvState;
  /** Spielabschnitt in Worten: "2. Viertel", "Runde 2", "Satz 2", "Map 2", "Halbzeit" */
  seg?: string;
  /** Spielminute oder Restzeit der Quelle: "63'", "6:59" */
  clock?: string;
  /** Zusatz zum Endstand: "n. V.", "n. E.", "n. P." */
  end?: string;
  /** ISO-Zeitpunkt (UTC) oder null, wenn unbekannt */
  kickoff: string | null; timeKind: TimeKind;
  /** Zeitpunkt, zu dem dieser Stand bei der Quelle abgerufen wurde (ISO) */
  asOf: string;
  href: string;
  demo?: boolean;
  /** Tipp fürs Tippspiel möglich (auswertbare Modellwerte vorhanden). Fehlt die Angabe, ist es unbekannt. */
  tipp?: boolean;
  /** Kurze Meldung zum Event: letzte Änderung ("66' Tor Ouattara") oder Hinweis ("Startelf bestätigt · zwei Änderungen") */
  note?: string;
  /** Kampfbilanzen laut Quelle (Siege-Niederlagen-Unentschieden), nur Kampfsport */
  rec?: [string | undefined, string | undefined];
  /** Sieger laut Quelle (Einzelsportarten, nach Ende). null: ohne Sieger */
  won?: "a" | "b" | null;
  /** Kampfposition auf der Fightcard (1 = erster Kampf) */
  order?: number;
  top?: boolean;
  /** Event ohne zwei Gegner (Turnier mit Rangliste): a.name ist der Titel, b.name die Unterzeile, es gibt keinen Zweierstand. */
  solo?: boolean;
};
export const isLive = (e: Pick<Ev, "state">) => e.state === "live" || e.state === "pause";
/** Abschnitt und Uhr als ein Text für die Detailansicht: "2. Viertel · 6:59", "63'", "Halbzeit". */
export const phaseText = (e: Pick<Ev, "seg" | "clock">) => [e.seg, e.clock].filter(Boolean).join(" · ");
/** Stand älter als maxMin Minuten, obwohl das Event läuft: dann gilt "Daten verzögert". */
export function isStale(e: Pick<Ev, "state" | "asOf">, nowMs: number, maxMin = 3): boolean {
  const t = Date.parse(e.asOf);
  // Ohne lesbare Abrufzeit ist das Alter unbekannt. Das zählt im laufenden Spiel als verzögert und nie als frisch.
  return isLive(e) && (!Number.isFinite(t) || nowMs - t > maxMin * 60000);
}
export type Lead = "a" | "b" | "tie" | "none";
/** Führung nur bei laufendem Event mit zwei echten Zahlen. Vor Beginn keine Siegerfarbe, bei Gleichstand neutral, fehlender Stand ist nie 0. */
export function lead(e: Pick<Ev, "state" | "a" | "b">): Lead {
  if (!isLive(e)) return "none";
  const x = e.a.score, y = e.b.score;
  if (x == null || y == null) return "none";
  return x > y ? "a" : y > x ? "b" : "tie";
}
/** Sieger nach Ende (nur zur Gewichtung der Namen, ohne Farbe). */
export function winner(e: Pick<Ev, "state" | "a" | "b"> & { won?: "a" | "b" | null }): "a" | "b" | null {
  if (e.state === "post" && e.won !== undefined) return e.won;
  if (e.state !== "post" || e.a.score == null || e.b.score == null || e.a.score === e.b.score) return null;
  return e.a.score > e.b.score ? "a" : "b";
}
export type View = "alle" | "live" | "fav";
export type SortMode = "zeit" | "liga";
export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").toLowerCase().trim();
/** Suche über Teilnehmer, Wettbewerb und Land. Ohne Rücksicht auf Groß-/Kleinschreibung, Akzente und Umlaute ("munchen" findet "München"). */
export function matchesQ(e: Ev, q: string): boolean {
  const t = norm(q.slice(0, 60));
  return !t || [e.a.name, e.b.name, e.comp, e.country ?? "", e.sub ?? ""].some((x) => norm(x).includes(t));
}
export type Filter = { sport: SportKey | "alle"; view: View; q: string; followed: ReadonlySet<string>; teams?: ReadonlySet<string> };
export const isFav = (e: Ev, f: Pick<Filter, "followed" | "teams">) => f.followed.has(e.id) || !!f.teams && (f.teams.has(e.a.name) || f.teams.has(e.b.name));
export function applyFilter(evs: Ev[], f: Filter): Ev[] {
  return evs.filter((e) => (f.sport === "alle" || e.sport === f.sport) && (f.view !== "live" || isLive(e)) && (f.view !== "fav" || isFav(e, f)) && matchesQ(e, f.q));
}
const tms = (e: Ev) => (e.kickoff && Number.isFinite(Date.parse(e.kickoff)) ? Date.parse(e.kickoff) : Infinity);
const si = (k: SportKey) => SPORTS.findIndex((s) => s.key === k);
const byTime = (a: Ev, b: Ev) => tms(a) - tms(b) || (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id);
export type Block = { key: string; label: string; sport?: SportKey; slug?: string; country?: string; items: Ev[] };
/** "Nach Uhrzeit": erst was läuft, dann was kommt (früheste zuerst), dann Beendetes (neueste zuerst), zuletzt Verlegtes und Abgesagtes. */
export function blocksByTime(evs: Ev[]): Block[] {
  const live = evs.filter(isLive).sort(byTime), pre = evs.filter((e) => e.state === "pre").sort(byTime);
  const post = evs.filter((e) => e.state === "post").sort((a, b) => byTime(b, a)), off = evs.filter((e) => e.state === "verlegt" || e.state === "abgesagt").sort(byTime);
  return [{ key: "live", label: "Läuft jetzt", items: live }, { key: "pre", label: "Als Nächstes", items: pre }, { key: "post", label: "Beendet", items: post }, { key: "off", label: "Verlegt oder abgesagt", items: off }].filter((b) => b.items.length);
}
/** "Nach Liga": dieselben Events je Wettbewerb. Reihenfolge: gemerkte Wettbewerbe, dann Sportart, dann die Reihenfolge der Daten (order). */
export function blocksByComp(evs: Ev[], favSlugs: ReadonlySet<string> = new Set()): Block[] {
  const m = new Map<string, Block & { first: number }>();
  evs.forEach((e, i) => { const k = `${e.sport}|${e.slug ?? e.comp}`; if (!m.has(k)) m.set(k, { key: k, label: e.comp, sport: e.sport, slug: e.slug, country: e.country, items: [], first: i }); m.get(k)!.items.push(e); });
  const fav = (b: Block) => (b.slug && favSlugs.has(b.slug) ? 0 : 1);
  return [...m.values()].sort((x, y) => fav(x) - fav(y) || si(x.sport!) - si(y.sport!) || x.first - y.first).map(({ first: _f, ...b }) => ({ ...b, items: b.items.sort((p, q) => (isLive(q) ? 1 : 0) - (isLive(p) ? 1 : 0) || byTime(p, q)) })); // eslint-disable-line @typescript-eslint/no-unused-vars
}
export function counts(evs: Ev[], f: Pick<Filter, "followed" | "teams">): { bySport: Record<SportKey, number>; live: number; fav: number; all: number } {
  const bySport = Object.fromEntries(SPORTS.map((s) => [s.key, 0])) as Record<SportKey, number>;
  for (const e of evs) bySport[e.sport]++;
  return { bySport, live: evs.filter(isLive).length, fav: evs.filter((e) => isFav(e, f)).length, all: evs.length };
}
/** Der nächste bestätigte Start (für "Gerade läuft kein Fußball · nächster Anstoß ..."). Geschätzte und offene Zeiten zählen nicht. */
export function nextConfirmed(evs: Ev[], nowMs: number): Ev | null {
  return evs.filter((e) => e.state === "pre" && e.timeKind === "bestaetigt" && tms(e) >= nowMs - 5 * 60000).sort(byTime)[0] ?? null;
}
/** Die Auswahl bleibt stabil: Steht die gewählte ID noch in der Liste, ändert ein Datenupdate nichts. Sonst: laufendes Event, dann nächstes gemerktes, dann nächster bestätigter Termin, dann das erste der Liste. */
export function pickSelection(evs: Ev[], current: string | null, followed: ReadonlySet<string>, nowMs: number): string | null {
  if (current && evs.some((e) => e.id === current)) return current;
  const live = evs.filter(isLive).sort(byTime)[0];
  if (live) return live.id;
  const pre = evs.filter((e) => e.state === "pre").sort(byTime);
  return (pre.find((e) => followed.has(e.id)) ?? nextConfirmed(evs, nowMs) ?? pre[0] ?? evs[0])?.id ?? null;
}
/** Zeitspalte der Zeile. Geschätzte und offene Zeiten werden nie als bestätigter Start dargestellt. */
export function timeLabel(e: Ev, fmt: (iso: string) => string): { main: string; sub: string } {
  if (e.state === "verlegt") return e.end === "unterbrochen" ? { main: "Stopp", sub: "unterbrochen" } : { main: "Verlegt", sub: e.end ?? "" };
  if (e.state === "abgesagt") return { main: "Abgesagt", sub: e.end ?? "" };
  if (e.state === "post") return { main: "Ende", sub: e.end ?? "" };
  if (e.state === "pause") return { main: "Pause", sub: e.seg ?? "" };
  if (e.state === "live" && (e.sport === "mma" || e.sport === "boxen")) return { main: e.seg ?? "Live", sub: e.clock ?? "Live" }; // Kampf: Runde vorn, Rundenzeit darunter
  if (e.state === "live") return { main: e.clock ?? e.seg ?? "Live", sub: e.clock && e.seg ? e.seg : "Live" };
  if (e.timeKind === "anschluss") return { main: "Danach", sub: "im Anschluss" };
  if (e.timeKind === "unbekannt" || !e.kickoff) return { main: "Offen", sub: "Zeit offen" };
  return e.timeKind === "geschaetzt" ? { main: fmt(e.kickoff), sub: "geschätzt" } : { main: fmt(e.kickoff), sub: "" };
}
/** Monogramm als Ersatz für Wappen ohne Bildfreigabe: zwei Buchstaben und einer von vier ruhigen Tönen. Nie Grün oder Rot, damit kein Status vorgetäuscht wird. */
export function monogram(name: string): { text: string; tone: 0 | 1 | 2 | 3 } {
  const skip = /^(fc|sc|sv|vfb|vfl|tsg|tsv|fsv|rb|ac|as|cf|cd|ud|sd|afc|1|1\.|de|la|el|the|team)$/i;
  const w = name.replace(/[^\p{L}\p{N}\s.-]/gu, " ").split(/[\s-]+/).filter(Boolean), core = w.filter((x) => !skip.test(x));
  const p = core.length ? core : w, text = (p.length > 1 ? p[0][0] + p[1][0] : (p[0] ?? "?").slice(0, 2)).toUpperCase();
  let h = 0; for (const c of name) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  return { text, tone: (h % 4) as 0 | 1 | 2 | 3 };
}

/** all: Schalter "Alle Sportarten" (zeigt auch Sportarten außerhalb der persönlichen Auswahl, ohne die Auswahl zu ändern). */
export type ListInit = { sport: SportKey | "alle"; view: View; sort: SortMode; q: string; multi: string[]; all: boolean };
/** Startzustand einer Ereignisliste aus der Adresse (s, v, g, q, mv, alle). Dieselbe Funktion gilt auf dem Server und im Browser,
 *  damit "Zurück" im Verlauf denselben Zustand ergibt wie ein Direktaufruf. lockLive: Live-Zentrale, immer Live-Filter und ohne Suche. */
export function listInit(get: (k: string) => string | null | undefined, ids: ReadonlySet<string>, lockLive = false): ListInit {
  const v = get("v");
  return { sport: parseSport(get("s") ?? undefined), view: lockLive || v === "live" || get("live") === "1" ? "live" : v === "fav" ? "fav" : "alle", sort: get("g") === "liga" ? "liga" : "zeit",
    q: lockLive ? "" : (get("q") ?? "").slice(0, 60), multi: (get("mv") ?? "").split(",").filter((x) => ids.has(x)).slice(0, 4), all: get("alle") === "1" };
}
