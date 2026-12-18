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
export function MatchRow({ m }: { m: Match }) {
  const live = m.state === "in", done = m.state === "post";
  return (
    <Link href={`/spiel/${encodeURIComponent(m.id)}`} className="card">
      <div className="row"><b>{m.home} – {m.away}</b>{live ? <Badge t="LIVE" /> : done ? <Badge t="ABGESCHLOSSEN" /> : <span className="mu">{timeOf(m.kickoff)}</span>}</div>
      <div className="row mu"><span>{m.league}</span>{m.state !== "pre" && <b style={{ color: "var(--tx)" }}>{m.homeScore} : {m.awayScore}{live && m.clock ? ` · ${m.clock}` : ""}</b>}</div>
    </Link>
  );
}
