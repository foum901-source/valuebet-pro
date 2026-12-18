import Link from "next/link";
import { Match, Pick, timeOf } from "@/lib/data";
export const pct = (p: number) => `${(p * 100).toFixed(0)} %`;
export function Top({ updatedAt }: { updatedAt?: string }) {
  return <div className="top"><div className="logo">Value<b>Bet</b> Pro</div>{updatedAt && <span className="mu">Stand {timeOf(updatedAt)}</span>}</div>;
}
export const Badge = ({ t }: { t: "LIVE" | "BERECHNET" | "NICHT VERFÜGBAR" | "ABGESCHLOSSEN" }) => <span className={`chip ${t === "LIVE" ? "hoch" : ""}`}>{t}</span>;
export function PickCard({ p, m }: { p: Pick; m: Match }) {
  return (
    <Link href={`/spiel/${encodeURIComponent(m.id)}`} className="card">
      <div className="mu">{m.home} – {m.away} · {m.league} · {timeOf(m.kickoff)}</div>
      <div className="row"><div><span className="mu">{p.market}: </span><span className="pick">{p.pick}</span></div><span className="odds" title="Faire Modellquote, keine Buchmacherquote">{p.fair.toFixed(2)}</span></div>
      <div className="bar"><i style={{ width: `${p.prob * 100}%` }} /></div>
      <div className="row mu" style={{ marginTop: 6 }}><span><Badge t="BERECHNET" /> Modell {pct(p.prob)}</span><span>Datenqualität: {m.model?.quality}</span></div>
    </Link>
  );
}
export function MatchRow({ m, showLeague = true }: { m: Match; showLeague?: boolean }) {
  const live = m.state === "in", done = m.state === "post";
  const pr = (k: string) => m.model?.picks.find((p) => p.pick === k)?.prob;
  const h = pr("Heimsieg"), d = pr("Unentschieden"), a = pr("Auswärtssieg");
  return (
    <Link href={`/spiel/${encodeURIComponent(m.id)}`} className="card">
      <div className="row"><b>{m.home} – {m.away}</b>{live ? <span className="live">LIVE {m.clock}</span> : done ? <Badge t="ABGESCHLOSSEN" /> : <span className="mu">{timeOf(m.kickoff)}</span>}</div>
      <div className="row mu"><span>{showLeague ? m.league : ""}</span>{m.state !== "pre" && <b style={{ color: "var(--tx)" }}>{m.homeScore} : {m.awayScore}</b>}</div>
      {m.state === "pre" && h !== undefined && d !== undefined && a !== undefined && (<>
        <div className="tri"><i style={{ width: `${h * 100}%` }} /><i style={{ width: `${d * 100}%` }} /><i style={{ width: `${a * 100}%` }} /></div>
        <div className="tl"><span>1 · {pct(h)}</span><span>X · {pct(d)}</span><span>2 · {pct(a)}</span></div>
      </>)}
    </Link>
  );
}
