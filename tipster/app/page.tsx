import { IS_DEMO, matches, topSingles, topCombos, longtime, ev, allTips } from "@/lib/data";
import { TipCard, Top, pct } from "@/components/Ui";
import Link from "next/link";
export default function Home() {
  const singles = topSingles(5), combos = topCombos(5);
  const best = singles[0];
  return (
    <>
      <Top demo={IS_DEMO} />
      <div className="hero">
        <small>Heute · {matches.length} Spiele analysiert · {allTips().length} Tipps</small>
        <h1>Deine KI-Tipps für heute</h1>
        <p>Alles auf einen Blick: Wahrscheinlichkeit, Quote und Value. Keine Recherche nötig.</p>
      </div>
      {best && (<><h2>🔥 Tipp des Tages</h2><TipCard tip={best} /></>)}
      <h2>Top 5 Einzelwetten</h2>
      {singles.map((t) => <TipCard key={t.id} tip={t} />)}
      <h2>Top 5 Kombis</h2>
      {combos.map((c, i) => (
        <div className="card legs" key={i}>
          <div className="row"><b>Kombi {i + 1}</b><span className="odds">{c.odds.toFixed(2)}</span></div>
          {c.legs.map((l) => (<div key={l.id} className="row"><span><Link href={`/spiel/${l.matchId}`}>{l.pick}</Link> <span className="mu">· {l.market}</span></span><span className="mu">{pct(l.prob)}</span></div>))}
          <div className="mu" style={{ marginTop: 6 }}>Gesamtchance laut KI: {pct(c.prob)} · Value {((c.prob * c.odds - 1) * 100).toFixed(1)} %</div>
        </div>
      ))}
      <h2>Langzeitwetten</h2>
      {longtime.map((l) => (
        <div className="card" key={l.title}>
          <div className="row"><div><div className="mu">{l.title}</div><div className="pick">{l.pick}</div></div><span className="odds">{l.odds.toFixed(2)}</span></div>
          <div className="bar"><i style={{ width: `${l.prob * 100}%` }} /></div>
        </div>
      ))}
      <div className="note" style={{ marginTop: 16 }}>Wetten bergen ein Verlustrisiko. Die Tipps sind KI-Schätzungen und keine Garantie. Ab 18. Hilfe: BZgA 0800 1 37 27 00.</div>
    </>
  );
}
