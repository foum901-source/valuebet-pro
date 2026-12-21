import Link from "@/components/Link";
import { Top, Badge } from "@/components/Ui";
import AnalyseNav from "@/components/AnalyseNav";
import ScopeBar from "@/components/ScopeBar";
import { SIcon } from "@/components/SportIcon";
import { rest, dbReady } from "@/lib/db";
import { summarize, buckets, MIN_N, type Obs } from "@/lib/metrics";
import { streak, byLeague, byMonth, brierCurve, type BRow } from "@/lib/bilanz";
import { GUESS_RATE, hitRate, leagueInfo } from "@/lib/guete";
import { readMine } from "@/lib/mine";
import { allOn, inMine, mineLabel } from "@/lib/prefs";
import { sportOfSlug } from "@/lib/ev";
import { memo } from "@/lib/memo";
export const dynamic = "force-dynamic";
/** Supabase liefert höchstens 1000 Zeilen pro Abfrage, deshalb seitenweise laden (stabile Sortierung nach id). */
async function loadRows(): Promise<BRow[]> {
  const out: BRow[] = [];
  for (let off = 0; off < 100000; off += 1000) {
    const page = await rest<BRow[]>(`predictions?select=fixture_id,market,selection,model_prob,status,league,kickoff&source=eq.modell&status=in.(gewonnen,verloren)&order=id&limit=1000&offset=${off}`);
    out.push(...page); if (page.length < 1000) break;
  }
  return out;
}
const pc = (x: number | null, d = 0) => (x === null ? "–" : `${(x * 100).toFixed(d).replace(".", ",")} %`);
const f3 = (x: number | null) => (x === null ? "–" : x.toFixed(3).replace(".", ","));
const obs = (r: BRow[]): Obs[] => r.map((x) => ({ p: Number(x.model_prob), hit: x.status === "gewonnen" }));
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Berlin" }) : "–");
/** Modellgüte (V6.2): oben eine Trefferquote, die jeder versteht, mit Anzahl und Zeitraum. Darunter erwartet gegen tatsächlich als Diagramm, Serie und Rekord,
 *  die Wettbewerbe mit Namen, Flagge und Sportart. Brier-Score, Log Loss und Skill stehen nur in der aufklappbaren Expertenansicht, mit Erklärung. */
export default async function Bilanz({ searchParams }: { searchParams: Promise<{ alle?: string }> }) {
  let rows: BRow[] = [], err = "";
  const at = new Date().toISOString();
  if (!dbReady()) err = "Datenbank nicht verbunden.";
  else try {
    // Für alle gleich und teuer: höchstens alle 5 Minuten neu laden, der Sportfilter läuft danach pro Person.
    rows = [...(await memo("bilanz:rows", 5 * 60e3, loadRows))];
  } catch { err = "Die Auswertung konnte gerade nicht geladen werden."; }
  // Persönliche Sportauswahl (strikt): Ohne Schalter zählen nur Wettbewerbe der eigenen Sportarten.
  const { mine } = await readMine(), all = allOn(mine, (await searchParams).alle === "1"), hidden = all ? 0 : rows.filter((r) => !inMine(sportOfSlug(r.league), mine)).length;
  if (!all) rows = rows.filter((r) => inMine(sportOfSlug(r.league), mine));
  const hr = hitRate(rows), sum = summarize(obs(rows)), bs = buckets(obs(rows)).filter((b) => b.n > 0), sr = streak(rows), leagues = byLeague(rows), months = byMonth(rows), curve = brierCurve(rows);
  const markets = [...new Set(rows.map((r) => r.market))].sort().map((m) => ({ m, s: summarize(obs(rows.filter((r) => r.market === m))) }));
  const pts = curve.length > 1 ? curve.map((v, i) => `${(i / (curve.length - 1)) * 300},${60 - Math.min(1, v / 0.4) * 56}`).join(" ") : "";
  const few = hr.games < MIN_N;
  return (<>
    <Top updatedAt={at} refresh="off" /><AnalyseNav cur="guete" />
    <div className="hero"><small>Modellgüte</small><h1>Wie gut liegt das Modell wirklich?</h1><p>Jede Vorhersage wird vor Anpfiff gespeichert und nach dem Spiel ausgewertet. Nichts wird nachträglich geändert.</p></div>
    <ScopeBar mine={mine} all={all} hrefAll="/bilanz?alle=1" hrefMine="/bilanz" />
    {err && <div className="note"><Badge t="NICHT VERFÜGBAR" /> {err}</div>}
    {!err && hr.games === 0 && <div className="v-empty"><b>{mine && !all ? `Für ${mineLabel(mine)} gibt es noch keine ausgewerteten Vorhersagen` : "Es gibt noch keine ausgewerteten Vorhersagen"}</b>
      Ausgewertet wird nach Abpfiff, täglich am frühen Morgen. Bis dahin zeigt die App bewusst keine Zahlen.{hidden > 0 && <><br /><Link className="btn ghost" href="/bilanz?alle=1">Alle Sportarten anzeigen</Link></>}</div>}
    {hr.games > 0 && hr.rate !== null && (<>
      <section className="v-guete" aria-label="Trefferquote">
        <div className="big"><b>{pc(hr.rate)}</b><span>richtig vorhergesagt</span></div>
        <p>In <b>{hr.hits} von {hr.games} Spielen</b> trat der Ausgang ein, den das Modell für am wahrscheinlichsten hielt (Sieg, Niederlage oder, wo es das gibt, Unentschieden).</p>
        <div className="meta"><span><SIcon n="heute" />{day(hr.from)} bis {day(hr.to)}</span><span><SIcon n="check" />{hr.games} ausgewertete Spiele</span></div>
        <p className="mu">Zum Vergleich: Wer bei jedem dieser Spiele zufällig einen der möglichen Ausgänge wählt, träfe im Schnitt {pc(hr.guess ?? GUESS_RATE)} (bei drei Ausgängen jedes dritte Spiel, bei zwei jedes zweite).{few ? ` Noch zu wenig Daten: Ab ${MIN_N} Spielen ist eine erste Aussage möglich, belastbar wird es erst mit mehreren hundert.` : ""}</p>
      </section>
      <div className="v-streak" aria-label="Serie und Rekord"><div><b>{sr.current}</b><span>{sr.current === 1 ? "Treffer" : "Treffer"} in Folge</span></div><div><b>{sr.best}</b><span>Rekord</span></div><p className="mu">Bei drei möglichen Ausgängen sind Serien vor allem Zufall. Sie sagen wenig über die nächsten Spiele.</p></div>
      {bs.length > 0 && <section className="v-box" aria-label="Erwartet gegen tatsächlich">
        <h3>Erwartet gegen tatsächlich</h3>
        <p className="mu">Wenn das Modell etwa 60 % sagt, sollte es in etwa 60 % der Fälle eintreten. Je näher die beiden Balken beieinander liegen, desto ehrlicher sind seine Prozentwerte. Gezählt sind alle gespeicherten Vorhersagen, nicht nur der Spielausgang.</p>
        <Calib bs={bs} />
      </section>}
      <h2 className="v-h2">Nach Wettbewerb</h2>
      <div className="v-links one">{leagues.map(({ league, spiele, s }) => { const li = leagueInfo(league), h = hitRate(rows.filter((r) => r.league === league)); return (
        <div key={league} className="v-link v-lgq" data-sport={li.sport}><SIcon n={li.sport} /><span><b>{li.flag && <span className="flag" aria-hidden="true">{li.flag}</span>}{li.name}</b><small>{li.country ? `${li.country} · ` : ""}{spiele} {spiele === 1 ? "Spiel" : "Spiele"}{s.ausreichend ? "" : " · noch zu wenig für eine Aussage"}</small></span>
          <span className="q"><b>{pc(h.rate)}</b><small>richtig</small></span></div>); })}</div>
      <details className="v-expert">
        <summary>Expertenansicht: Brier-Score, Log Loss, Skill und Kalibrierung</summary>
        <p className="mu">Diese Kennzahlen bewerten die Prozentwerte selbst, nicht nur, ob der wahrscheinlichste Ausgang eintrat.</p>
        <dl>
          <div><dt>Brier-Score</dt><dd>{f3(sum.brier)}</dd><p>Mittlere quadrierte Abweichung zwischen Prozentwert und Ergebnis. 0 wäre perfekt, ein Münzwurf mit 50 % ergibt 0,25. Kleiner ist besser.</p></div>
          <div><dt>Log Loss</dt><dd>{f3(sum.logLoss)}</dd><p>Bestraft sichere Aussagen, die danebenliegen, besonders stark. Kleiner ist besser.</p></div>
          <div><dt>Skill</dt><dd>{sum.skill === null ? "–" : sum.skill.toFixed(3).replace(".", ",")}</dd><p>Vergleich mit einer festen Vorhersage in Höhe der Trefferquote. Über 0 ist das Modell besser als diese Basis, unter 0 schlechter. Mit wenig Daten schwankt der Wert stark.</p></div>
          <div><dt>Ausgewertet</dt><dd>{sum.n}</dd><p>Einzelne Vorhersagen aus {new Set(rows.map((r) => r.fixture_id)).size} Spielen, durchschnittlich {pc(sum.erwartet, 1)} vorhergesagt, {pc(sum.tatsaechlich, 1)} eingetreten.</p></div>
        </dl>
        {pts && <><h3>Brier-Score im Verlauf</h3><svg viewBox="0 0 300 64" width="100%" role="img" aria-label="Verlauf des Brier-Scores"><polyline points={pts} fill="none" stroke="var(--pk)" strokeWidth="2" /></svg><p className="mu">Laufender Wert nach Anstoßzeit, ab {MIN_N} Vorhersagen. Je tiefer, desto besser. Skala 0 bis 0,4.</p></>}
        <h3>Kalibrierung mit 95-%-Bereich</h3>
        <p className="mu">Pro Spiel gibt es mehrere zusammenhängende Vorhersagen (zum Beispiel Sieg und Doppelte Chance). Die Bereiche sind deshalb eher zu schmal.</p>
        <table className="tbl"><thead><tr><th>Vorhergesagt</th><th>Anzahl</th><th>Erwartet</th><th>Eingetreten</th><th>95-%-Bereich</th></tr></thead>
          <tbody>{bs.map((b) => <tr key={b.von}><td>{(b.von * 100).toFixed(0)}–{(b.bis * 100).toFixed(0)} %</td><td>{b.n}</td><td>{pc(b.erwartet)}</td><td>{pc(b.tatsaechlich)}</td><td>{b.ci ? `${pc(b.ci[0])} bis ${pc(b.ci[1])}` : "–"}{b.n < MIN_N ? " (wenige Fälle)" : ""}</td></tr>)}</tbody></table>
        {months.length > 0 && <><h3>Nach Monat</h3><table className="tbl"><thead><tr><th>Monat</th><th>Anzahl</th><th>Erwartet</th><th>Eingetreten</th><th>Brier</th></tr></thead><tbody>{months.map(({ monat, s }) => <tr key={monat}><td>{new Date(monat + "-01T12:00:00Z").toLocaleDateString("de-DE", { month: "long", year: "numeric" })}</td><td>{s.n}</td><td>{pc(s.erwartet, 1)}</td><td>{pc(s.tatsaechlich, 1)}</td><td>{f3(s.brier)}</td></tr>)}</tbody></table></>}
        <h3>Nach Markt</h3><table className="tbl"><thead><tr><th>Markt</th><th>Anzahl</th><th>Erwartet</th><th>Eingetreten</th><th>Brier</th></tr></thead><tbody>{markets.map(({ m, s }) => <tr key={m}><td>{m}</td><td>{s.n}</td><td>{pc(s.erwartet, 1)}</td><td>{pc(s.tatsaechlich, 1)}</td><td>{f3(s.brier)}</td></tr>)}</tbody></table>
        <a className="more" href="/api/bilanz" download>Alle ausgewerteten Vorhersagen als CSV herunterladen</a>
      </details>
    </>)}
    <div className="note" style={{ marginTop: 16 }}>Das ist eine Messung der Vorhersagegüte, kein Gewinnversprechen. Ein gutes Modell garantiert keinen Erfolg bei einzelnen Spielen. Nur Spiele, die vor Anpfiff gespeichert wurden, zählen.</div>
  </>);
}
/** Erwartet gegen tatsächlich je Bereich als Balkenpaar (HTML, damit es auf jeder Breite scharf und lesbar bleibt). Zahlen stehen als Text daneben. */
function Calib({ bs }: { bs: { von: number; bis: number; n: number; erwartet: number; tatsaechlich: number }[] }) {
  return (<figure className="v-calib" aria-label="Erwartete und tatsächliche Trefferquote je Bereich der Vorhersage">
    {bs.map((b) => <div key={b.von} className="r">
      <span className="lb">{(b.von * 100).toFixed(0)}–{(b.bis * 100).toFixed(0)} %</span>
      <span className="bars"><i className="e" style={{ width: `${b.erwartet * 100}%` }} /><i className="t" style={{ width: `${b.tatsaechlich * 100}%` }} /></span>
      <span className="v"><b>{Math.round(b.tatsaechlich * 100)} %</b><small>statt {Math.round(b.erwartet * 100)} % · {b.n}×</small></span></div>)}
    <figcaption className="mu"><span className="k e" />Erwartet (Prozentwert des Modells) <span className="k t" />Tatsächlich eingetreten. Rechts: eingetreten statt erwartet, dahinter die Anzahl.</figcaption>
  </figure>);
}
