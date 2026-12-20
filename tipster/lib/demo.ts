// Isolierter Demo-Datensatz (V5): ausschließlich erfundene Wettbewerbe, Mannschaften und Personen. Ein kompletter Sportabend mit allen sieben Sportarten.
// Er ist nur unter /demo erreichbar, trägt dort dauerhaft "Demo · Beispieldaten" und gelangt nie in echte Ranglisten, Nachrichten, KI-Antworten oder Modellbilanzen.
// Alle IDs beginnen mit "demo:" und passen damit auf keine Schnittstelle, die echte Spiel-IDs erwartet.
import type { Ev } from "./sport";
import type { Bout } from "./fight";
import type { FightResult, RankResult, Result, SeriesResult, TeamResult, TennisResult } from "./result";
import type { Observed, Thesis } from "./thesis";
export type DStat = { label: string; a: string; b: string; av?: number; bv?: number };
export type DEvent = { min: number; side: "a" | "b"; kind: "tor" | "gelb" | "rot"; player: string };
export type Analyse = { kern: string; einfach: string; faktoren: { text: string; beleg: string }[]; gegen: string; unsicher: string; fehlt: string[]; premium?: string[]; stand: string; changed?: { vorher: string; jetzt: string; grund: string; quelle: string; at: string } };
export type Detail = {
  tabs: string[];
  result?: Result;
  /** Fußball: Ereignisse mit Minute. Der Spielstand der Demo wird daraus berechnet, damit Stand und Zusammenfassung nie auseinanderlaufen. */
  timeline?: DEvent[];
  /** Simulierter letzter Besuch (Spielminute) für "Was habe ich verpasst?" */
  lastVisitMin?: number;
  seit?: { t: string; text: string }[];
  stats?: DStat[];
  statsNote?: string;
  lineup?: { at: string; changes: { team: string; pos: string; out: string; in: string; stat: string }[]; note: string };
  analyse?: Analyse;
  creator?: { thesis: Thesis; obs: Observed; evidence: string; removable?: string }[];
  bracket?: { round: string; matches: { a: string; b: string; score?: string; live?: boolean }[] }[];
  compare?: { rows: DStat[]; note: string };
  facts?: string[];
};
export type Demo = { now: string; events: Ev[]; details: Record<string, Detail>; card: Bout[]; cardInfo: { id: string; name: string; city: string; source: string }; archived: { title: string; text: string }[] };
export const DEMO_CARD = "demo:arena08";
export const isDemoId = (id: string) => id.startsWith("demo:");
export function buildDemo(now: Date): Demo {
  const at = (min: number) => new Date(now.getTime() + min * 60000).toISOString(), asOf = at(0);
  const ev = (e: Omit<Ev, "demo" | "asOf" | "timeKind" | "href"> & Partial<Pick<Ev, "asOf" | "timeKind">>): Ev => ({ timeKind: "bestaetigt", asOf, ...e, demo: true, href: `/demo/e/${e.id.slice(5)}` });
  const kampf = (rounds: number, r: Partial<FightResult> = {}): FightResult => ({ kind: "kampf", rounds, ...r });
  const card: Bout[] = [
    { id: "demo:f1", order: 1, a: "Mona Voss", b: "Jana Linde", cls: "Fliegengewicht", status: "post", timeKind: "bestaetigt", startsAt: at(-165), result: kampf(3, { method: "aufgabe", round: 1, time: "2:10", winner: "a" }) },
    { id: "demo:f2", order: 2, a: "Sven Arndt", b: "Ali Demir", cls: "Weltergewicht", status: "post", timeKind: "bestaetigt", startsAt: at(-130), result: kampf(3, { method: "unentschieden", winner: null, official: [{ judge: "Punktrichterin 1", calls: ["a", "b", "even"] }, { judge: "Punktrichter 2", calls: ["a", "b", "a"] }, { judge: "Punktrichter 3", calls: ["b", "b", "a"] }] }) },
    { id: "demo:f3", order: 3, a: "Pia Moll", b: "Rosa Beck", cls: "Strohgewicht", status: "post", timeKind: "bestaetigt", startsAt: at(-90), result: kampf(3, { method: "no_contest", round: 2, time: "1:05", winner: null }) },
    { id: "demo:f4", order: 4, a: "Ilse Hartwig", b: "Dora Lenz", cls: "Leichtgewicht", status: "live", timeKind: "bestaetigt", startsAt: at(-9), result: kampf(3, { round: 2 }) },
    { id: "demo:f5", order: 5, a: "Tobi Frank", b: "Ben Okoro", cls: "Halbschwergewicht", status: "pre", timeKind: "anschluss", startsAt: null, result: kampf(3) },
    { id: "demo:f6", order: 6, a: "Kaya", b: "Ritter", cls: "Mittelgewicht", title: true, main: true, status: "pre", timeKind: "geschaetzt", startsAt: at(55), result: kampf(5), changed: "Gegnerwechsel: Ritter ersetzt Brandl." },
  ];
  const fight = (b: Bout): Ev => ev({ id: b.id, sport: "mma", comp: "Arena 08", country: "Berlin", sub: `${b.main ? "Hauptkampf · " : ""}${b.cls}${b.title ? " · Titelkampf" : ""} · ${b.result.rounds} Runden`, a: { name: b.a, score: null }, b: { name: b.b, score: null },
    state: b.status === "live" ? "live" : b.status === "post" ? "post" : "pre", seg: b.status === "live" ? `Runde ${b.result.round}` : undefined, kickoff: b.startsAt, timeKind: b.timeKind, order: b.order, note: b.changed ? "Gegnerwechsel · neue Paarung" : undefined });
  const tl: DEvent[] = [{ min: 23, side: "b", kind: "tor", player: "Petersen" }, { min: 41, side: "a", kind: "gelb", player: "Okonkwo" }, { min: 57, side: "a", kind: "tor", player: "Brandt" }, { min: 66, side: "a", kind: "tor", player: "Yilmaz" }];
  const goals = (side: "a" | "b") => tl.filter((e) => e.kind === "tor" && e.side === side).length;
  const eh2: TeamResult = { kind: "team", periods: [{ label: "1. Drittel", a: 1, b: 1, kind: "reg" }, { label: "2. Drittel", a: 0, b: 1, kind: "reg" }, { label: "3. Drittel", a: 1, b: 0, kind: "reg" }, { label: "Verl.", a: 0, b: 0, kind: "ot" }, { label: "Penalty", a: 1, b: 0, kind: "so" }] };
  const bb2: TeamResult = { kind: "team", periods: [{ label: "1. Viertel", a: 22, b: 19, kind: "reg" }, { label: "2. Viertel", a: 20, b: 24, kind: "reg" }, { label: "3. Viertel", a: 25, b: 23, kind: "reg" }, { label: "4. Viertel", a: 21, b: 22, kind: "reg" }, { label: "Verl.", a: 11, b: 6, kind: "ot" }] };
  const te2: TennisResult = { kind: "tennis", sets: [{ a: 6, b: 4 }, { a: 2, b: 3 }], end: "aufgabe", retired: "b" };
  const es2: SeriesResult = { kind: "serie", bestOf: 3, maps: [{ name: "Hafen", a: 13, b: 8, state: "post" }, { name: "Kraftwerk", a: 13, b: 11, state: "post" }, { name: "Bahnhof", a: null, b: null, state: "offen" }] };
  const es3: RankResult = { kind: "rangliste", rules: ["total", "wins", "elims"], rows: [
    { name: "Duo Polarlicht", games: [22, 14, 31, 9], wins: 1, elims: 19, total: 76 }, { name: "Duo Kometen", games: [31, 8, 12, 25], wins: 1, elims: 16, total: 76 },
    { name: "Duo Nordwind", games: [12, 27, 6, 18], wins: 0, elims: 14, total: 63 }, { name: "Duo Flutlicht", games: [5, 30, null, 20], wins: 1, elims: 11, total: 55 },
    { name: "Duo Steinbock", games: [9, 3, 22, 11], wins: 0, elims: 9, total: 45 }, { name: "Duo Abendrot", games: [null, null, null, null], wins: null, elims: null, total: null },
  ] };
  const events: Ev[] = [
    ev({ id: "demo:fb1", sport: "fussball", comp: "Demo-Liga Nord", country: "Demoland", a: { name: "Nordstadt", score: goals("a") }, b: { name: "Hafenstadt", score: goals("b") }, state: "live", clock: "68'", kickoff: at(-85), note: "66' Tor · Yilmaz", top: true }),
    ev({ id: "demo:fb2", sport: "fussball", comp: "Demo-Liga Nord", country: "Demoland", a: { name: "Südkap", score: null }, b: { name: "Bergwerk", score: null }, state: "pre", kickoff: at(95), note: "Startelf bestätigt · zwei Änderungen" }),
    ev({ id: "demo:fb3", sport: "fussball", comp: "Demo-Pokal", country: "Demoland", sub: "Viertelfinale", a: { name: "Seestadt", score: null }, b: { name: "Waldau", score: null }, state: "pre", kickoff: at(215) }),
    ev({ id: "demo:eh1", sport: "eishockey", comp: "Demo-Eishockey-Liga", country: "Demoland", a: { name: "Nordhafen Eisbären", score: 3 }, b: { name: "Südtal Wölfe", score: 2 }, state: "live", seg: "2. Drittel", clock: "12:40", kickoff: at(-48) }),
    ev({ id: "demo:eh2", sport: "eishockey", comp: "Demo-Eishockey-Liga", country: "Demoland", a: { name: "Bergland Falken", score: 3 }, b: { name: "Ostsee Robben", score: 2 }, state: "post", end: "n. P.", kickoff: at(-190) }),
    ev({ id: "demo:bb1", sport: "basketball", comp: "Demo-Basketball-Liga", country: "Demoland", a: { name: "Küstenstadt Falken", score: 64 }, b: { name: "Flusstal Bären", score: 71 }, state: "live", seg: "3. Viertel", clock: "4:12", kickoff: at(-75) }),
    ev({ id: "demo:bb2", sport: "basketball", comp: "Demo-Basketball-Liga", country: "Demoland", a: { name: "Seetal Giants", score: 99 }, b: { name: "Bergland Bullen", score: 94 }, state: "post", end: "n. V.", kickoff: at(-200) }),
    ev({ id: "demo:te1", sport: "tennis", comp: "Demo Open", country: "Demoland", sub: "Hartplatz · Viertelfinale", a: { name: "Lea Weiß", score: 1 }, b: { name: "Nora Okafor", score: 0 }, state: "live", seg: "Satz 2", kickoff: at(-55) }),
    ev({ id: "demo:te2", sport: "tennis", comp: "Demo Open", country: "Demoland", sub: "Hartplatz · Viertelfinale", a: { name: "Mara Stein", score: 1 }, b: { name: "Ines Kraus", score: 0 }, state: "post", end: "Aufgabe", kickoff: at(-150) }),
    ev({ id: "demo:es1", sport: "esport", comp: "Demo Masters", country: "Taktik-Shooter", sub: "Halbfinale · Best of 3", a: { name: "Team Aurora", score: 1 }, b: { name: "Team Nebula", score: 0 }, state: "live", seg: "Map 2", kickoff: at(-62) }),
    ev({ id: "demo:es2", sport: "esport", comp: "Demo Masters", country: "Taktik-Shooter", sub: "Halbfinale · Best of 3", a: { name: "Team Zenit", score: 2 }, b: { name: "Team Orbit", score: 0 }, state: "post", kickoff: at(-180) }),
    ev({ id: "demo:es3", sport: "esport", comp: "Demo Royale Cup", country: "Battle Royale", sub: "Finale · Spiel 4 von 6", a: { name: "Demo Royale Cup · Finale", score: null }, b: { name: "6 Duos · Rangliste nach Punkten", score: null }, state: "live", seg: "Spiel 4", kickoff: at(-70), solo: true }),
    ...card.filter((b) => b.order >= 4).map(fight),
    ev({ id: "demo:bx1", sport: "boxen", comp: "Demo-Boxgala", country: "Hamburg", sub: "Supermittelgewicht · Titelkampf · 12 Runden", a: { name: "Lindner", score: null }, b: { name: "Mbeki", score: null }, state: "pre", kickoff: at(240), timeKind: "geschaetzt" }),
    ev({ id: "demo:bx2", sport: "boxen", comp: "Demo-Boxgala", country: "Hamburg", sub: "Weltergewicht · 8 Runden", a: { name: "Aksoy", score: null }, b: { name: "Brenner", score: null }, state: "post", end: "Abbruch R4", kickoff: at(-60) }),
  ];
  const thesisStart = at(-85);
  const details: Record<string, Detail> = {
    "demo:fb1": {
      tabs: ["Überblick", "Statistik", "Aufstellung", "Analyse", "Creator"], timeline: tl, lastVisitMin: 52,
      stats: [{ label: "Ballbesitz", a: "56 %", b: "44 %", av: 56, bv: 44 }, { label: "Schüsse", a: "11", b: "5", av: 11, bv: 5 }, { label: "Schüsse seit Minute 53", a: "6", b: "1", av: 6, bv: 1 }, { label: "Ecken", a: "4", b: "2", av: 4, bv: 2 }, { label: "Ecken bis zur Pause", a: "2", b: "1", av: 2, bv: 1 }],
      statsNote: "Chancenqualität (xG) fehlt im Demo-Datensatz und wird nicht geschätzt.",
      lineup: { at: at(-145), changes: [], note: "Beide Startelfs bestätigt. Keine Änderung gegenüber der Vorabmeldung." },
      analyse: { kern: "Nordstadt hat das Spiel gedreht: zwei Tore seit Minute 57.", einfach: "Nordstadt lag zurück und führt jetzt. Seit der 53. Minute schießt fast nur noch Nordstadt aufs Tor.",
        faktoren: [{ text: "Seit Minute 53 sechs Abschlüsse Nordstadt, einer Hafenstadt.", beleg: "Demo-Ereignisliste, Minute 53 bis 68" }, { text: "Zwei der sechs Abschlüsse führten zu Toren (57', 66').", beleg: "Demo-Ereignisliste" }, { text: "Ballbesitz 56 zu 44 Prozent.", beleg: "Demo-Statistik, Stand Minute 68" }],
        gegen: "Ohne die Qualität der Chancen lässt sich nicht sagen, ob der Trend hält. Zwei Tore aus sechs Schüssen sind mehr, als man auf Dauer erwarten kann.",
        unsicher: "Kein geprüftes Live-Modell: Es gibt bewusst keine neue Siegwahrscheinlichkeit.", fehlt: ["Chancenqualität (xG)", "Ereignisdaten zu Zweikämpfen und Pässen"],
        premium: ["Vergleich der Abschlüsse vor und nach Minute 53", "Gegenüberstellung mit der Vorhersage vor Anpfiff"], stand: asOf },
      creator: [
        { thesis: { id: "t1", author: "Lena (Demo-Creator)", text: "Nordstadt hat bis zur Pause mindestens drei Ecken.", kind: "pruefbar", metric: "ecken_h1_a", op: ">=", value: 3, period: "bis zur Halbzeit", publishedAt: at(-200) }, obs: { ecken_h1_a: 2 }, evidence: "Demo-Statistik: Ecken Nordstadt bis zur Pause = 2", removable: "ecken_h1_a" },
        { thesis: { id: "t2", author: "Lena (Demo-Creator)", text: "Nordstadt wirkt heute mutiger als zuletzt.", kind: "meinung", publishedAt: at(-200) }, obs: {}, evidence: "" },
        { thesis: { id: "t3", author: "Jonas (Demo-Creator)", text: "Es fallen insgesamt mindestens drei Tore.", kind: "pruefbar", metric: "tore_gesamt", op: ">=", value: 3, period: "reguläre Spielzeit", publishedAt: at(-30) }, obs: { tore_gesamt: 3 }, evidence: "Demo-Ereignisliste: 3 Tore" },
      ],
    },
    "demo:fb2": {
      tabs: ["Überblick", "Aufstellung", "Analyse"], seit: [{ t: "vor 20 Min.", text: "Startelf bestätigt · zwei Änderungen" }],
      lineup: { at: at(-20), changes: [{ team: "Südkap", pos: "Rechtsverteidigung", out: "Maurer", in: "Weber", stat: "Weber: 14 Einsätze, 1 Vorlage (Demo-Saison)" }, { team: "Südkap", pos: "Sturm", out: "Krämer", in: "Ilic", stat: "Ilic: 9 Einsätze, 3 Tore (Demo-Saison)" }], note: "Bestätigte Startelf laut Demo-Aufstellungsmeldung. Einsatzzeiten der beiden Spieler fehlen." },
      stats: [{ label: "Tabellenplatz", a: "4.", b: "11." }, { label: "Tore pro Spiel", a: "1,8", b: "1,1", av: 1.8, bv: 1.1 }],
      analyse: { kern: "Südkap geht als Tabellenvierter ins Spiel, mit zwei Änderungen in der bestätigten Startelf.", einfach: "Südkap steht besser da. Zwei Spieler sind neu in der Startelf. Was das ausmacht, lässt sich aus den Daten nicht sagen.",
        faktoren: [{ text: "Tabellenplatz 4 gegen 11.", beleg: "Demo-Tabelle" }, { text: "1,8 gegen 1,1 Tore pro Spiel.", beleg: "Demo-Tabelle, Saisonwerte" }, { text: "Weber ersetzt Maurer, Ilic ersetzt Krämer.", beleg: "Demo-Aufstellungsmeldung" }],
        gegen: "Ilic hat in neun Einsätzen dreimal getroffen. Ob er Krämer ersetzt, ist bei so wenigen Spielen offen.",
        unsicher: "Das Demo-Modell bezieht Aufstellungen nicht ein. Wegen der beiden Änderungen ändert sich deshalb keine Zahl.", fehlt: ["Einsatzzeiten von Weber und Ilic", "Form der letzten Spiele"], stand: at(-20),
        changed: { vorher: "Startelf offen, Analyse nur aus Tabellenwerten", jetzt: "Startelf bestätigt, zwei Änderungen, Zahlen unverändert", grund: "Bestätigte Aufstellung", quelle: "Demo-Aufstellungsmeldung", at: at(-20) } },
    },
    "demo:fb3": { tabs: ["Überblick"], facts: ["Pokalspiel ohne Tabellenwerte: Dafür gibt es keine Modellrechnung.", "Bei Unentschieden folgen Verlängerung und Elfmeterschießen. Sie werden getrennt von der regulären Spielzeit geführt."] },
    "demo:eh1": { tabs: ["Überblick", "Statistik"], seit: [{ t: "2. Drittel", text: "Tor Nordhafen Eisbären · 3:2" }],
      result: { kind: "team", periods: [{ label: "1. Drittel", a: 1, b: 1, kind: "reg" }, { label: "2. Drittel", a: 2, b: 1, kind: "reg" }] },
      stats: [{ label: "Schüsse", a: "21", b: "17", av: 21, bv: 17 }, { label: "Strafminuten", a: "4", b: "6", av: 4, bv: 6 }, { label: "Tore in Überzahl", a: "1", b: "0", av: 1, bv: 0 }] },
    "demo:eh2": { tabs: ["Überblick"], result: eh2, facts: ["Nach 60 Minuten stand es 2:2. Das Penaltyschießen entschied das Spiel, der Sieger erhält genau ein Tor zum Endstand.", "Aussagen zur regulären Spielzeit werden am 2:2 gemessen, nicht am Endstand."] },
    "demo:bb1": { tabs: ["Überblick", "Statistik"], seit: [{ t: "3. Viertel", text: "Flusstal baut die Führung auf sieben Punkte aus." }],
      result: { kind: "team", periods: [{ label: "1. Viertel", a: 18, b: 22, kind: "reg" }, { label: "2. Viertel", a: 22, b: 20, kind: "reg" }, { label: "3. Viertel", a: 24, b: 29, kind: "reg" }] },
      stats: [{ label: "Wurfquote", a: "44 %", b: "49 %", av: 44, bv: 49 }, { label: "Ballverluste", a: "9", b: "6", av: 9, bv: 6 }, { label: "Rebounds", a: "28", b: "31", av: 28, bv: 31 }] },
    "demo:bb2": { tabs: ["Überblick"], result: bb2, facts: ["Nach vier Vierteln stand es 88:88. Die Verlängerung ging 11:6 an die Seetal Giants."] },
    "demo:te1": { tabs: ["Sätze", "Turnierbaum"], result: { kind: "tennis", sets: [{ a: 6, b: 4 }, { a: 3, b: 2 }] },
      stats: [{ label: "Asse", a: "5", b: "3", av: 5, bv: 3 }, { label: "1. Aufschlag im Feld", a: "68 %", b: "61 %", av: 68, bv: 61 }, { label: "Breakbälle genutzt", a: "2 von 4", b: "1 von 3" }],
      bracket: [{ round: "Viertelfinale", matches: [{ a: "Lea Weiß", b: "Nora Okafor", score: "6:4, 3:2", live: true }, { a: "Mara Stein", b: "Ines Kraus", score: "6:4, 2:3 Aufgabe Kraus" }, { a: "Tess Brandl", b: "Yuki Sommer" }, { a: "Alma Voigt", b: "Rike Thoma" }] }, { round: "Halbfinale", matches: [{ a: "Siegerin Weiß gegen Okafor", b: "Mara Stein" }, { a: "Siegerin Brandl gegen Sommer", b: "Siegerin Voigt gegen Thoma" }] }] },
    "demo:te2": { tabs: ["Sätze"], result: te2, facts: ["Ines Kraus gab im zweiten Satz beim Stand von 2:3 auf. Das Teilergebnis bleibt stehen, es wird kein weiterer Satz gezählt."] },
    "demo:es1": { tabs: ["Maps"], seit: [{ t: "Map 1", text: "Team Aurora gewinnt Map 1 mit 13:9." }], result: { kind: "serie", bestOf: 3, maps: [{ name: "Hafen", a: 13, b: 9, state: "post" }, { name: "Kraftwerk", a: 7, b: 5, state: "live" }, { name: "Bahnhof", a: null, b: null, state: "offen" }] } },
    "demo:es2": { tabs: ["Maps"], result: es2, facts: ["Die Serie endete 2:0. Map 3 wurde nicht gespielt und zählt für niemanden."] },
    "demo:es3": { tabs: ["Rangliste"], result: es3, facts: ["Punkte je Spiel aus Platzierung und Eliminierungen. Bei Gleichstand entscheiden zuerst Siege, dann Eliminierungen.", "Ein fehlender Spielstand ist kein Nullergebnis: Duo Flutlicht hat für Spiel 3 keinen gemeldeten Wert, Duo Abendrot noch gar keinen Stand."] },
    "demo:f6": {
      tabs: ["Fightcard", "Vergleich", "Analyse", "Creator"],
      compare: { rows: [{ label: "Bilanz", a: "12 Siege, 2 Niederlagen", b: "10 Siege, 3 Niederlagen" }, { label: "Treffer pro Minute", a: "4,1 (14 Kämpfe)", b: "3,6 (13 Kämpfe)", av: 4.1, bv: 3.6 }, { label: "Takedown-Erfolg", a: "fehlt", b: "fehlt" }, { label: "Siege vor der Zeit", a: "7 von 12", b: "4 von 10", av: 7 / 12, bv: 4 / 10 }], note: "Gleicher Zeitraum (gesamte Laufbahn im Demo-Datensatz), Fallzahl in Klammern. Fehlende Werte bleiben offen und werden nicht geschätzt." },
      analyse: { kern: "Für das neue Duell Kaya gegen Ritter gibt es noch keine belegte Vorhersage.", einfach: "Der Gegner hat gewechselt. Die frühere Analyse galt Kaya gegen Brandl und passt nicht mehr.",
        faktoren: [{ text: "Fightcard mit Reihenfolge, Gewichtsklasse und Rundenzahl ist bestätigt.", beleg: "Demo-Fightcard Arena 08" }, { text: "Kaya trifft im Schnitt etwas häufiger (4,1 gegen 3,6 pro Minute).", beleg: "Demo-Kampfstatistik" }, { text: "Kaya gewinnt häufiger vor der Zeit (7 von 12 gegen 4 von 10).", beleg: "Demo-Kampfbilanz" }],
        gegen: "Ritter ist kurzfristig eingesprungen. Wie er sich auf Kaya einstellt, zeigen die Zahlen nicht.", unsicher: "Kein geprüftes Modell für Kampfsport: Es gibt bewusst keine Siegwahrscheinlichkeit.", fehlt: ["Takedown- und Kontrollzeiten", "Bestätigte Startzeit des Hauptkampfs"], stand: asOf,
        changed: { vorher: "Kaya gegen Brandl", jetzt: "Kaya gegen Ritter", grund: "Gegnerwechsel", quelle: "Demo-Fightcard Arena 08", at: at(-240) } },
      creator: [{ thesis: { id: "t4", author: "Malik (Demo-Creator)", text: "Der Hauptkampf geht nicht über die volle Distanz.", kind: "pruefbar", metric: "ende_runde", op: "<=", value: 4, period: "Hauptkampf", publishedAt: at(-120) }, obs: {}, evidence: "" }],
    },
    "demo:f4": { tabs: ["Fightcard", "Vergleich"], compare: { rows: [{ label: "Bilanz", a: "6 Siege, 1 Niederlage", b: "5 Siege, 2 Niederlagen" }, { label: "Treffer pro Minute", a: "fehlt", b: "fehlt" }], note: "Für diesen Kampf liegen keine Trefferstatistiken vor. Gegnerinnen, Reihenfolge und Quelle sind bestätigt." } },
    "demo:f5": { tabs: ["Fightcard"], facts: ["Der Kampf beginnt im Anschluss an Kampf 4. Eine feste Uhrzeit gibt es nicht."] },
    "demo:bx1": { tabs: ["Vergleich", "Analyse"], compare: { rows: [{ label: "Bilanz", a: "24 Siege, 1 Niederlage", b: "19 Siege, 2 Niederlagen" }, { label: "K.-o.-Siege", a: "15 von 24", b: "9 von 19", av: 15 / 24, bv: 9 / 19 }, { label: "Reichweite", a: "fehlt", b: "fehlt" }], note: "Demo-Werte. Statistische Treffer und daraus abgeleitete Einschätzungen einzelner Runden sind kein Punktrichterurteil." },
      analyse: { kern: "Zwei Boxer mit nur drei Niederlagen zusammen. Eine belegte Vorhersage gibt es nicht.", einfach: "Beide verlieren selten. Lindner gewinnt öfter durch K. o.", faktoren: [{ text: "Lindner: 15 seiner 24 Siege durch K. o.", beleg: "Demo-Kampfbilanz" }, { text: "Mbeki: 9 seiner 19 Siege durch K. o.", beleg: "Demo-Kampfbilanz" }, { text: "Angesetzt sind 12 Runden, es geht um einen Titel.", beleg: "Demo-Ansetzung" }], gegen: "Eine K.-o.-Quote sagt nichts über die Stärke der früheren Gegner.", unsicher: "Kein geprüftes Modell für Boxen.", fehlt: ["Reichweite und Auslage", "Stärke der bisherigen Gegner"], stand: asOf } },
    "demo:bx2": { tabs: ["Überblick"], result: kampf(8, { method: "abbruch", round: 4, time: "1:48", winner: "a" }), facts: ["Der Kampf wurde in Runde 4 abgebrochen. Gewertet sind nur die drei vollständig geboxten Runden, für die übrigen fünf gibt es keine Wertung."] },
  };
  return { now: asOf, events, details, card, cardInfo: { id: DEMO_CARD, name: "Arena 08", city: "Berlin", source: "Demo-Fightcard (erfunden)" }, archived: [{ title: "Archiviert: Kaya gegen Brandl", text: "Die Analyse zum ursprünglichen Duell bleibt unverändert beim alten Kampf und wird nicht auf Ritter übertragen. Es wurde keine neue Vorhersage in deinem Namen angelegt." }] };
}
/** Spielstand eines Demo-Fußballspiels aus der Ereignisliste. Nimmt man ein Tor heraus, ändern sich Stand und Zusammenfassung gemeinsam. */
export function scoreFrom(tl: DEvent[], without: number[] = []): { a: number; b: number } {
  const g = tl.filter((e, i) => e.kind === "tor" && !without.includes(i));
  return { a: g.filter((e) => e.side === "a").length, b: g.filter((e) => e.side === "b").length };
}
/** Was seit der genannten Spielminute passiert ist (Tore und rote Karten), mit laufendem Zwischenstand. */
export function sinceMinute(tl: DEvent[], names: [string, string], minute: number, without: number[] = []): { t: string; text: string }[] {
  let a = 0, b = 0; const out: { t: string; text: string }[] = [];
  tl.forEach((e, i) => {
    if (without.includes(i)) return;
    if (e.kind === "tor") { if (e.side === "a") a++; else b++; }
    if (e.min > minute && e.kind !== "gelb") out.push({ t: `${e.min}'`, text: e.kind === "tor" ? `Tor ${names[e.side === "a" ? 0 : 1]} · ${a}:${b} · ${e.player}` : `Rote Karte ${names[e.side === "a" ? 0 : 1]} · ${e.player}` });
  });
  return out;
}
