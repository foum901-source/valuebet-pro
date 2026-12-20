import { Top, Badge } from "@/components/Ui";
import AnalyseNav from "@/components/AnalyseNav";
import { rest, dbReady } from "@/lib/db";
import { summarize, buckets, wilson, MIN_N, type Obs } from "@/lib/metrics";
import { streak, byLeague, byMonth, brierCurve } from "@/lib/bilanz";
export const revalidate = 300;
type Row = { fixture_id: string; market: string; selection: string; model_prob: number; status: "gewonnen" | "verloren"; league: string; kickoff: string };
const pc = (x: number | null, d = 0) => (x === null ? "–" : `${(x * 100).toFixed(d)} %`);
const f3 = (x: number | null) => (x === null ? "–" : x.toFixed(3));
const obs = (r: Row[]): Obs[] => r.map((x) => ({ p: Number(x.model_prob), hit: x.status === "gewonnen" }));
export default async function Bilanz() {
  let rows: Row[] = [], err = "";
  if (!dbReady()) err = "Datenbank nicht verbunden.";
  else try {
    // Supabase liefert höchstens 1000 Zeilen pro Abfrage, deshalb seitenweise laden (stabile Sortierung nach id).
    for (let off = 0; off < 100000; off += 1000) {
      const page = await rest<Row[]>(`predictions?select=fixture_id,market,selection,model_prob,status,league,kickoff&source=eq.modell&status=in.(gewonnen,verloren)&order=id&limit=1000&offset=${off}`);
      rows.push(...page); if (page.length < 1000) break;
    }
  } catch (e) { err = (e as Error).message; }
  const spiele = new Set(rows.map((r) => r.fixture_id)).size;
  const all = summarize(obs(rows)), bs = buckets(obs(rows));
  const markets = [...new Set(rows.map((r) => r.market))].sort().map((m) => ({ m, s: summarize(obs(rows.filter((r) => r.market === m))) }));
  const sr = streak(rows), leagues = byLeague(rows), months = byMonth(rows), curve = brierCurve(rows);
  const pts = curve.length > 1 ? curve.map((v, i) => `${(i / (curve.length - 1)) * 300},${60 - Math.min(1, v / 0.4) * 56}`).join(" ") : "";
  return (<>
    <Top /><AnalyseNav cur="guete" />
    <div className="hero"><small>Modellgüte</small><h1>Wie gut liegt das Modell wirklich?</h1><p>Jede Vorhersage wird vor Spielbeginn gespeichert und nach dem Spiel ausgewertet. Nichts wird nachträglich geändert.</p></div>
    {err && <div className="note"><Badge t="NICHT VERFÜGBAR" /> {err}</div>}
    {!err && all.n === 0 && <div className="note"><Badge t="NICHT VERFÜGBAR" /> Es gibt noch keine ausgewerteten Vorhersagen. Die ersten Spiele werden nach Abpfiff automatisch ausgewertet (täglich am frühen Morgen). Bis dahin zeigt die App bewusst keine Zahlen.</div>}
    {all.n > 0 && (<>
      {spiele < MIN_N && <div className="note" style={{ marginBottom: 12 }}><b>Noch zu wenig Daten:</b> {all.n} Vorhersagen aus {spiele} Spielen. Ab {MIN_N} Spielen ist eine erste Aussage möglich, belastbar wird es erst mit mehreren hundert.</div>}
      <div className="card"><div className="row"><b>Ausgewertet</b><span>{all.n} Vorhersagen · {spiele} Spiele</span></div>
        <div className="row"><span className="mu">Durchschnitt der Modellwerte</span><span>{pc(all.erwartet, 1)}</span></div>
        <div className="row"><span className="mu">Tatsächliche Trefferquote</span><span>{pc(all.tatsaechlich, 1)}</span></div>
        <div className="row"><span className="mu">Brier-Score (kleiner ist besser)</span><span>{f3(all.brier)}</span></div>
        <div className="row"><span className="mu">Log-Loss (kleiner ist besser)</span><span>{f3(all.logLoss)}</span></div>
        <div className="row"><span className="mu">Besser als feste Basisrate? (Skill)</span><span>{all.skill === null ? "–" : all.skill.toFixed(3)}</span></div>
        <div className="mu" style={{ marginTop: 8, fontSize: 12 }}>Skill über 0: Das Modell unterscheidet besser als eine feste Vorhersage in Höhe der Trefferquote. Unter 0: schlechter. Mit wenig Daten schwankt der Wert stark.</div></div>
      <h2>Serie</h2>
      <div className="card"><div className="row"><b>{sr.current} {sr.current === 1 ? "Spiel" : "Spiele"} in Folge</b><span className="mu">Rekord {sr.best}</span></div>
        <div className="mu">Gezählt wird, ob die wahrscheinlichste Ergebnis-Auswahl (Heim, Remis, Auswärts) stimmte. Basis: {sr.games} Spiele. Eine Serie sagt wenig über die Zukunft, bei drei möglichen Ausgängen sind Serien Zufall.</div></div>
      {pts && <><h2>Brier-Score im Verlauf</h2><div className="card"><svg viewBox="0 0 300 64" width="100%" role="img" aria-label="Verlauf des Brier-Scores"><polyline points={pts} fill="none" stroke="var(--gold)" strokeWidth="2" /></svg>
        <div className="mu">Laufender Wert nach Anstoßzeit, ab {MIN_N} Vorhersagen. Je tiefer, desto besser. Skala 0 bis 0,4.</div></div></>}
      {months.length > 0 && <><h2>Nach Monat</h2>{months.map(({ monat, s }) => <div key={monat} className="card"><div className="row"><b>{monat}</b><span className="mu">n = {s.n}{s.ausreichend ? "" : " · zu wenig"}</span></div><div className="row mu"><span>erwartet {pc(s.erwartet, 1)} · tatsächlich {pc(s.tatsaechlich, 1)}</span><span>Brier {f3(s.brier)}</span></div></div>)}</>}
      <h2>Nach Wettbewerb</h2>
      {leagues.map(({ league, s, spiele }) => <div key={league} className="card"><div className="row"><b>{league}</b><span className="mu">{spiele} Spiele · n = {s.n}{s.ausreichend ? "" : " · zu wenig"}</span></div><div className="row mu"><span>erwartet {pc(s.erwartet, 1)} · tatsächlich {pc(s.tatsaechlich, 1)}</span><span>Brier {f3(s.brier)}</span></div></div>)}
      <a className="more" href="/api/bilanz" download>Bilanz als CSV herunterladen</a>
      <h2>Kalibrierung</h2>
      <div className="mu" style={{ marginBottom: 8 }}>Sagt das Modell 70 %, sollte es in etwa 70 % der Fälle eintreten. Der Bereich in Klammern ist das 95-%-Konfidenzintervall. Achtung: Pro Spiel gibt es mehrere zusammenhängende Vorhersagen (zum Beispiel Sieg und Doppelte Chance), die Intervalle sind deshalb eher zu optimistisch.</div>
      {bs.map((b) => (<div key={b.von} className="card"><div className="row"><b>{(b.von * 100).toFixed(0)}–{(b.bis * 100).toFixed(0)} % vorhergesagt</b><span className="mu">n = {b.n}</span></div>
        <div className="pr"><span>Erwartet</span><div className="bar"><i style={{ width: `${b.erwartet * 100}%` }} /></div><b>{pc(b.erwartet)}</b></div>
        <div className="pr"><span>Tatsächlich</span><div className="bar"><i style={{ width: `${b.tatsaechlich * 100}%` }} /></div><b>{pc(b.tatsaechlich)}</b></div>
        {b.ci && <div className="mu" style={{ fontSize: 12 }}>({pc(b.ci[0])} bis {pc(b.ci[1])}){b.n < MIN_N ? " · zu wenige Fälle" : ""}</div>}</div>))}
      <h2>Nach Markt</h2>
      {markets.map(({ m, s }) => (<div key={m} className="card"><div className="row"><b>{m}</b><span className="mu">n = {s.n}{s.ausreichend ? "" : " · zu wenig"}</span></div><div className="row mu"><span>erwartet {pc(s.erwartet, 1)} · tatsächlich {pc(s.tatsaechlich, 1)}</span><span>Brier {f3(s.brier)}</span></div></div>))}
    </>)}
    <div className="note" style={{ marginTop: 16 }}>Das ist eine Messung der Vorhersagegüte, kein Gewinnversprechen. Ein gutes Modell garantiert keinen Erfolg bei einzelnen Spielen. Nur Spiele, die vor Anpfiff gespeichert wurden, zählen.</div>
  </>);
}
