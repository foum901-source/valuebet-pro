import Link from "@/components/Link";
import { cookies } from "next/headers";
import { Top } from "@/components/Ui";
import AnalyseNav from "@/components/AnalyseNav";
import AnalyseView from "@/components/AnalyseView";
import { Crest } from "@/components/Crest";
import { SIcon } from "@/components/SportIcon";
import { MODELL_HINWEIS, analyse } from "@/lib/analyse";
import { getLocalDay, type Match } from "@/lib/data";
import { one } from "@/lib/days";
import { errorSummary, loadErrors, sourceOf, sportOfSlug } from "@/lib/ev";
import { isGuest } from "@/lib/guest";
import { readMine } from "@/lib/mine";
import { allOn, inMine } from "@/lib/prefs";
import ScopeBar from "@/components/ScopeBar";
import Upcoming from "@/components/Upcoming";
import { isTopspiel, maxProb } from "@/lib/klarheit";
import { matchHref } from "@/lib/matchLink";
import { logosOn } from "@/lib/media";
import { TZ_COOKIE, shiftYmd, validTz, whenIn, ymdIn } from "@/lib/tz";
import Calib from "@/components/Calib";
import { dbReady, rest } from "@/lib/db";
import { loadBilanzRows } from "@/lib/bilanzRows";
import { hitRate, leagueInfo } from "@/lib/guete";
import { byLeague, type BRow } from "@/lib/bilanz";
import { buckets, MIN_N } from "@/lib/metrics";
import { periodCompare, weekView, bySport, dailyCheck, homeBaseline, lastSettled } from "@/lib/overview";
import { SPORTS } from "@/lib/sport";
import { LEAGUES } from "@/lib/leagues";
const pc = (x: number | null, d = 0) => (x === null ? "–" : `${(x * 100).toFixed(d).replace(".", ",")} %`);
const dd = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short", timeZone: "Europe/Berlin" });
/** Analysen (V7): Die Einstiegsseite zeigt sofort Modell, Wochenrückblick, Modellgüte, Entwicklung, Leistung je Sportart und Wettbewerb,
 *  Datenqualität und tägliche Fehlerauswertung. Alle Zahlen aus gespeicherten, ausgewerteten Vorhersagen; kleine Stichproben sind gekennzeichnet.
 *  Darunter wie bisher: Analysen der heutigen Spiele. Früherer Kommentar: Analysen: oben die Analyse des gewählten Spiels (Kernaussage, drei belegte Einflussfaktoren, Gegenargument, Datenstand, Unsicherheit), daneben weitere analysierbare Spiele. Die Modellgüte hat einen eigenen Reiter. */
export default async function Analysen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams, guest = await isGuest(), tz = validTz((await cookies()).get(TZ_COOKIE)?.value), now = new Date(), today = ymdIn(now, tz), logos = logosOn(guest);
  const days = await Promise.all([getLocalDay(today, tz), getLocalDay(shiftYmd(today, 1), tz)]);
  const pre = days.flatMap((d) => d.matches).filter((m) => m.state === "pre" && Date.parse(m.kickoff) > now.getTime() - 5 * 60000), every = pre.filter((m) => m.model), want = one(sp.e);
  // Persönliche Sportauswahl (V6.2 strikt): Analysen nur aus den eigenen Sportarten, auch wenn dort gerade nichts ansteht. Eine andere Sportart erscheint nur mit dem Schalter
  // „Alle Sportarten anzeigen“ oder über einen Direktlink auf ein Spiel.
  const { mine } = await readMine(), all = allOn(mine, one(sp.alle) === "1"), ready = all ? every : every.filter((m) => inMine(sportOfSlug(m.slug), mine));
  const asked: Match | undefined = want ? pre.find((m) => m.id === want) : undefined;
  const q = (id: string) => `/analysen?e=${encodeURIComponent(id)}${mine && all ? "&alle=1" : ""}`;
  const focus = (asked?.model ? asked : undefined) ?? ready.find((m) => isTopspiel(m)) ?? [...ready].sort((a, b) => (maxProb(b.model) ?? 0) - (maxProb(a.model) ?? 0))[0];
  // Modellzahlen (gleiche Quelle wie die Modellgüte, im Server 5 Minuten zwischengespeichert), nach Sportauswahl gefiltert
  let rows: BRow[] = [], rowsErr = !dbReady();
  if (!rowsErr) try { rows = (await loadBilanzRows()).filter((r) => all || inMine(sportOfSlug(r.league), mine)); } catch { rowsErr = true; }
  const olg = LEAGUES.filter((l) => l.source === "OpenLigaDB" && (all || inMine(sportOfSlug(l.slug), mine))).map((l) => l.name);
  const nowMs = now.getTime(), hr = hitRate(rows), cmp = periodCompare(rows, nowMs), wk = weekView(rows, nowMs), hb = homeBaseline(rows), asOf = lastSettled(rows), sports = bySport(rows), check = dailyCheck(rows, nowMs);
  const lgs = byLeague(rows).slice(0, 8), bs = buckets(rows.filter((x) => x.market === "Ergebnis").map((x) => ({ p: Number(x.model_prob), hit: x.status === "gewonnen" }))).filter((b) => b.n > 0);
  const open = rowsErr ? null : await rest<{ fixture_id: string; league: string }[]>(`predictions?source=eq.modell&market=eq.Ergebnis&status=eq.offen&kickoff=gte.${new Date(nowMs - 7 * 864e5).toISOString()}&kickoff=lt.${now.toISOString()}&select=fixture_id,league&limit=1000`).then((x) => new Set(x.filter((r) => all || inMine(sportOfSlug(r.league), mine)).map((r) => r.fixture_id)).size).catch(() => null);
  const errs = loadErrors([...new Set(days.flatMap((d) => d.errors))]).filter((e) => all || !e.sport || inMine(e.sport, mine)).map((e) => e.text), withModel = pre.filter((m) => m.model).length;
  const few = (n: number) => n > 0 && n < MIN_N;
  const row = (m: Match) => (<Link key={m.id} href={q(m.id)} prefetch={false} scroll className="v-newsrow" aria-current={focus?.id === m.id ? "true" : undefined} style={focus?.id === m.id ? { background: "var(--fl)" } : undefined}>
    <span style={{ minWidth: 0 }}><small>{whenIn(m.kickoff, tz, now)} · {m.league}</small><b>{m.home} – {m.away}</b><small style={{ display: "block" }}>{analyse(m, sourceOf(m.slug)).kern}</small></span></Link>);
  return (<><Top /><AnalyseNav cur="spiele" />
    <header className="v-ph"><h1>Analysen</h1><span className="mu">Unser Modell, ehrlich gemessen</span></header>
    <ScopeBar mine={mine} all={all} hrefAll="/analysen?alle=1" hrefMine="/analysen" />
    {rowsErr ? <div className="note">Die Auswertungen sind gerade nicht erreichbar. Die Analysen der heutigen Spiele stehen weiter unten.</div> : hr.games === 0 ? <div className="note">Für {mine && !all ? "deine Sportarten" : "das Modell"} gibt es noch keine ausgewerteten Vorhersagen. Sobald Spiele vorbei und ausgewertet sind, stehen hier Trefferquote, Wochenrückblick und Modellgüte.</div> : <>
    <section className="v-ov" aria-label="Unser Modell">
      <div className="v-ov-big"><span className="mu">Trefferquote unseres Modells</span><b className="v-num">{pc(hr.rate)}</b><span>{hr.hits} von {hr.games} Spielen richtig · {hr.from ? dd(hr.from) : ""} bis {hr.to ? dd(hr.to) : ""}</span>{asOf && <span className="v-small">Stand der Auswertung: {dd(asOf)}, {new Date(asOf).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: tz })} Uhr</span>}
        {few(hr.games) && <span className="v-small">Kleine Stichprobe: Unter {MIN_N} Spielen schwankt die Quote stark.</span>}</div>
      <div className="v-ov-kpis">
        <div><b className="v-num">{cmp.change === null ? "–" : `${cmp.change > 0 ? "+" : ""}${cmp.change.toString().replace(".", ",")}`}</b><span>{cmp.change === null ? `Vergleich mit den 30 Tagen davor erst ab ${MIN_N} Spielen je Zeitraum (jetzt ${cmp.cur.games} und ${cmp.prev.games})` : `Prozentpunkte gegenüber den 30 Tagen davor (${cmp.cur.hits} von ${cmp.cur.games} gegen ${cmp.prev.hits} von ${cmp.prev.games})${cmp.noise ? ". Unterschied im Zufallsbereich" : ""}`}</span></div>
        <div><b className="v-num">{pc(hb.rate)}</b><span>träfe „immer Heimsieg“ bei diesen Spielen</span></div>
        <div><b className="v-num">{pc(hr.guess)}</b><span>träfe zufälliges Raten bei diesen Spielen</span></div>
      </div>
      <p className="mu">Gezählt wird je Spiel der Ausgang, den das Modell vor Anpfiff für am wahrscheinlichsten hielt. Fehlprognosen bleiben drin. Gezählt werden nur Spiele mit mittlerer oder hoher Datenqualität; NBA und NHL fließen nicht ein. <Link href="/bilanz">Alle Einzelheiten zur Modellgüte</Link></p>
    </section>
    <div className="v-grid two">
      <section className="v-box" aria-label="Wochenrückblick"><h2 className="v-h2">Die letzten 7 Tage</h2>
        {wk.cur.games ? <><div className="v-kpis"><div><b className="v-num">{wk.cur.games}</b><span>ausgewertete Spiele</span></div><div><b className="v-num">{wk.cur.hits}</b><span>richtig</span></div><div><b className="v-num">{wk.cur.misses}</b><span>falsch</span></div><div><b className="v-num">{open ?? "–"}</b><span>Spiele noch nicht ausgewertet</span></div><div><b className="v-num">{pc(wk.cur.avgProb)}</b><span>mittlere Sicherheit des Favoriten</span></div></div>
          <p>{wk.prev.games ? <>Trefferquote {pc(wk.cur.rate)} gegen {pc(wk.prev.rate)} in der Vorwoche ({wk.prev.hits} von {wk.prev.games}).</> : "Für die Vorwoche gibt es keine ausgewerteten Spiele zum Vergleich."}{few(wk.cur.games) ? " Kleine Stichprobe: Eine Woche ist viel Zufall." : ""}</p>
          {wk.cur.worst && <p className="mu">Größte Abweichung: {wk.cur.worst.selection} mit {pc(Number(wk.cur.worst.model_prob))} vorhergesagt, trat nicht ein ({leagueInfo(wk.cur.worst.league).name}, {dd(wk.cur.worst.kickoff)}).</p>}</>
          : <p className="mu">In den letzten 7 Tagen wurde kein Spiel ausgewertet.</p>}
        <Link href="/rueckblick" className="v-act">Wochenrückblick mit Überraschung und besten Tippern</Link>
      </section>
      <section className="v-box" aria-label="Modellgüte"><h2 className="v-h2">Wie zuverlässig sind unsere Prozentwerte?</h2>
        <p className="mu" style={{ marginTop: 0 }}>Sagt das Modell etwa 60 %, sollte es in etwa 60 % der Fälle eintreten. Nur Ergebnis-Vorhersagen, gezählt je möglichem Ausgang. Bereiche unter {MIN_N} Vorhersagen sind blass und unsicher; die Spanne in Klammern ist das 95-%-Intervall. Liegt der erwartete Wert darin, ist die Abweichung mit Zufall vereinbar.</p>
        {bs.length ? <Calib bs={bs} /> : <p className="mu">Noch zu wenig Daten.</p>}
        <details className="v-expert"><summary>Fachbegriffe kurz erklärt</summary><p><b>Brier-Score:</b> mittlere quadrierte Abweichung zwischen Prozentwert und Ergebnis, kleiner ist besser. <b>Log Loss:</b> bestraft sichere Fehlgriffe besonders. <b>Skill:</b> Vergleich mit einer festen Vorhersage, über 0 ist besser. Alle Werte stehen unter <Link href="/bilanz">Modellgüte</Link>.</p></details>
      </section>
    </div>
    <div className="v-grid two">
      <section className="v-box" aria-label="Leistung nach Sportart und Wettbewerb"><h2 className="v-h2">Nach Sportart</h2>
        {sports.map((s) => <div key={s.sport} className="v-perf" data-sport={s.sport}><SIcon n={s.sport} /><span>{SPORTS.find((x) => x.key === s.sport)?.label}</span><b>{pc(s.rate)}</b><small className="mu">{s.games} Spiele{few(s.games) ? " · kleine Stichprobe" : ""}</small></div>)}
        <h2 className="v-h2">Nach Wettbewerb</h2>
        {lgs.map(({ league }) => { const li = leagueInfo(league), h = hitRate(rows.filter((r) => r.league === league)); return <div key={league} className="v-perf" data-sport={li.sport}><SIcon n={li.sport} /><span>{li.flag && <span aria-hidden="true">{li.flag} </span>}{li.name}</span><b>{pc(h.rate)}</b><small className="mu">{h.games} Spiele{few(h.games) ? " · kleine Stichprobe" : ""}</small></div>; })}
      </section>
      <section className="v-box" aria-label="Tägliche Fehlerauswertung"><h2 className="v-h2">Tägliche Fehlerauswertung</h2>
        <p className="mu" style={{ marginTop: 0 }}>Jeden Morgen werden die Spiele des Vortags ausgewertet. Brier je Ergebnis-Auswahl, kleiner ist besser, Tage nach UTC. Ein einzelner Tag sagt wenig. Das Modell ändert sich nie automatisch.</p>
        <table className="v-daily"><thead><tr><th>Tag</th><th>Spiele</th><th>richtig</th><th>Brier</th></tr></thead><tbody>{check.map((c) => <tr key={c.day}><td>{dd(c.day)}</td><td>{c.games || "–"}</td><td>{c.games ? c.hits : "–"}</td><td>{c.brier === null ? "–" : c.brier.toFixed(3).replace(".", ",")}</td></tr>)}</tbody></table>
      </section>
    </div></>}
    <section className="v-box" aria-label="Datenqualität und Modelltransparenz"><h2 className="v-h2">Datenqualität und Modell</h2>
      <div className="v-kpis"><div><b className="v-num">{pre.length}</b><span>anstehende Spiele heute und morgen</span></div><div><b className="v-num">{withModel}</b><span>davon mit Modellrechnung</span></div><div><b className="v-num">{errs.length}</b><span>Quellen gerade nicht erreichbar</span></div></div>
      <details className="v-expert"><summary>Woher die Daten kommen, was einfließt und was fehlt</summary>
        <p><b>Daten:</b> Spielpläne, Stände und Tabellen von ESPN{olg.length ? `, für ${olg.join(", ").replace(/, ([^,]*)$/, " und $1")} von OpenLigaDB` : ""}. Ausgewertet wird mit den Endständen derselben Quellen.</p>
        <p><b>Einfluss:</b> Tore und Gegentore je Spiel aus der aktuellen Tabelle, zum Ligaschnitt hin geglättet, Heimvorteil. Basketball: Punkte je Spiel. Gerechnet wird bei jedem Abruf neu.</p>
        <p><b>Fehlt bisher:</b> Verletzungen, Sperren, Aufstellungen, Form der letzten Spiele, Reisestrapazen. Deshalb ist das Modell bewusst einfach und als nicht validiert gekennzeichnet.</p>
        <p><b>Weiterentwicklung:</b> Erst wenn eine geprüfte, erlaubte Quelle für Ausfälle angebunden ist, kommt sie ins Modell, und nur nach einem Vergleich auf zurückliegenden Spielen.</p>
        {errs.length > 0 && <p className="mu">Nicht erreichbar: {errorSummary(errs)}</p>}
      </details>
    </section>
    <h2 className="v-h2">Heutige Analysen</h2>
    <div className="v-grid two">
      <div>
        {asked && !asked.model && <div className="v-box"><h3>{asked.home} – {asked.away}: keine Analyse möglich</h3>Für dieses Spiel fehlen die Tabellenwerte beider Mannschaften (zum Beispiel Pokal oder Länderspiel). Ohne sie rechnet das Modell nicht, und es wird nichts geschätzt.{focus && <> Analysierbar ist stattdessen das Spiel unten.</>}</div>}
        {focus ? <>
          <Link href={`${matchHref(focus)}&tab=analyse`} prefetch={false} className="v-link" style={{ marginBottom: 12 }} data-sport={sportOfSlug(focus.slug)}><Crest name={focus.home} logo={logos ? focus.homeLogo : undefined} size="md" /><span><b>{focus.home} – {focus.away}</b><small>{focus.league} · {whenIn(focus.kickoff, tz, now)} Uhr</small></span><Crest name={focus.away} logo={logos ? focus.awayLogo : undefined} size="md" /></Link>
          <AnalyseView id={focus.id} a={analyse(focus, sourceOf(focus.slug))} stand={`Tabelle von ${sourceOf(focus.slug)}, aus dem Zwischenspeicher, stündlich erneuert`} compareHref={sportOfSlug(focus.slug) === "fussball" ? `${matchHref(focus)}&tab=statistik` : undefined} />
          <div className="v-links"><Link href="/bilanz" className="v-link"><SIcon n="check" /><span><b>Modellgüte</b><small>Die bisherige Bilanz des Modells, mit Treffern und Fehlprognosen</small></span></Link></div>
        </> : mine && !all ? <div className="v-empty"><b>In deinen Sportarten gibt es heute und morgen kein Spiel mit Modellrechnung</b>Das Modell braucht Tabellenwerte beider Mannschaften. Andere Sportarten zeigen wir nur, wenn du es willst.
          <Upcoming sports={mine} tz={tz} fromMs={now.getTime()} /><Link className="btn ghost" href="/analysen?alle=1">Alle Sportarten anzeigen</Link></div>
        : <div className="v-empty"><b>Für heute und morgen gibt es kein Spiel mit Modellrechnung</b>Das Modell braucht Tabellenwerte beider Mannschaften. {pre.length ? `Von ${pre.length} anstehenden Spielen hat keines diese Werte.` : "In den Daten steht gerade kein anstehendes Spiel."}</div>}
      </div>
      <div>
        {ready.length > 0 && <section className="v-blk" aria-label="Weitere analysierbare Spiele"><div className="v-blk-h">Analysierbare Spiele<span className="n">{ready.length}</span></div><div className="v-newsrow" style={{ minHeight: 0 }}><small>{MODELL_HINWEIS} Die Kurzsätze kommen aus der Modellrechnung und sind keine Empfehlung.</small></div>{ready.slice(0, 24).map(row)}{ready.length > 24 && <div className="v-newsrow"><small>Weitere {ready.length - 24} Spiele findest du über den Sporttag. Jede Spielseite hat den Reiter Analyse.</small></div>}</section>}
        <div className="v-links" style={{ gridTemplateColumns: "minmax(0,1fr)" }}>
          {(!mine || all || mine.some((k) => ["mma", "boxen", "tennis", "esport"].includes(k))) && <Link href="/demo?s=mma" className="v-link"><SIcon n="mma" /><span><b>Kämpfe, Tennis und E-Sport</b><small>Kämpfe und Tennis zeigt die App mit echten Ansetzungen und Ergebnissen, aber ohne Modellrechnung. E-Sport hat noch keine Datenquelle. Der Demo-Sportabend zeigt mit erfundenen Paarungen, wie Analysen dafür aussehen könnten.</small></span></Link>}
          {!guest && <Link href="/value" className="v-link"><SIcon n="krone" /><span><b>Marktquoten und Value <span className="ptag">Premium</span></b><small>Getrennte Vertiefung: Marktquote neben fairer Modellquote. Keine Empfehlung.</small></span></Link>}
        </div>
      </div>
    </div></>);
}
