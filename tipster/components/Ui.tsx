import Link from "next/link";
import { Tip, ev, matchOf } from "@/lib/data";
export const pct = (p: number) => `${(p * 100).toFixed(0)} %`;
export function TipCard({ tip, showMatch = true }: { tip: Tip; showMatch?: boolean }) {
  const m = matchOf(tip.matchId);
  const e = ev(tip);
  return (
    <Link href={`/spiel/${tip.matchId}`} className="card">
      {showMatch && m && <div className="mu">{m.home} – {m.away} · {m.kickoff}</div>}
      <div className="row"><div><span className="mu">{tip.market}: </span><span className="pick">{tip.pick}</span></div><span className="odds">{tip.odds.toFixed(2)}</span></div>
      <div className="bar"><i style={{ width: `${tip.prob * 100}%` }} /></div>
      <div className="row mu" style={{ marginTop: 6 }}>
        <span><span className={`chip ${tip.conf}`}>{tip.conf}</span>KI {pct(tip.prob)}</span>
        <span className={e > 0 ? "ev" : ""}>{e >= 0 ? "+" : ""}{(e * 100).toFixed(1)} % Value</span>
      </div>
    </Link>
  );
}
export function Top({ demo }: { demo: boolean }) {
  return <div className="top"><div className="logo">Tip<b>ster</b></div>{demo && <span className="demo">DEMO-DATEN</span>}</div>;
}
