import Link from "next/link";
import { LiveClock, LiveScoreNum } from "@/components/LiveScore";
import { liveFrom, shouldPoll } from "@/lib/live";
import Age from "@/components/Age";
import { SaveStar } from "@/components/Saved";
import { Match, Pick, timeOf } from "@/lib/data";
import { scoreMatrix, markets } from "@/lib/engine/poisson";
export const pct = (p: number) => `${(p * 100).toFixed(0)} %`;
export const LogoMark = () => (<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e8c777" /><stop offset="1" stopColor="#b8892b" /></linearGradient></defs><rect x="1" y="1" width="30" height="30" rx="9" fill="#0f1a2a" stroke="#2c3b50" /><circle cx="16" cy="16" r="9" fill="none" stroke="#2c3b50" strokeWidth="1.6" /><path d="M16 7a9 9 0 0 1 8.6 6.3" fill="none" stroke="url(#lg)" strokeWidth="2.6" strokeLinecap="round" /><path d="M7 16h18" stroke="#2c3b50" strokeWidth="1.4" /><circle cx="24.6" cy="13.3" r="2.2" fill="url(#lg)" /></svg>);
export function Top({ updatedAt }: { updatedAt?: string }) {
  return <div className="top"><div className="logo"><LogoMark />Value<b>Bet</b> Pro</div>{updatedAt && <Age iso={updatedAt} label="Seite erstellt" maxMinutes={30} />}</div>;
}
export const Badge = ({ t }: { t: "LIVE" | "BERECHNET" | "GESCHÄTZT" | "NICHT VERFÜGBAR" | "ABGESCHLOSSEN" }) => <span className={`chip ${t === "LIVE" ? "hoch" : ""}`}>{t}</span>;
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
const ymd8 = (iso: string) => iso.slice(0, 10).replaceAll("-", "");
const dk = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
/** Uhrzeit, bei anderen Tagen mit Wochentag und Datum. */
const whenOf = (iso: string) => dk(new Date(iso)) === dk(new Date()) ? timeOf(iso) : `${new Date(iso).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "Europe/Berlin" })} ${timeOf(iso)}`;
const Logo = ({ src }: { src?: string }) => src ? <img src={src} alt="" width={22} height={22} loading="lazy" className="lg" /> : <span className="lg" />;
const AskBtn = ({ m }: { m: Match }) => <Link href={`/chat?spiel=${encodeURIComponent(m.id)}&d=${ymd8(m.kickoff)}&t=${encodeURIComponent(`${m.home} – ${m.away}`)}`} className="more">💬 Frag Tipster zu diesem Spiel ›</Link>;
function MatchDetail({ m }: { m: Match }) {
  if (!m.model) return <div className="dt"><div className="note"><Badge t="NICHT VERFÜGBAR" /> Für dieses Spiel gibt es keine Tabellenwerte (zum Beispiel Pokalspiel), deshalb keine Rechnung.</div><Link href={`/spiel/${encodeURIComponent(m.id)}`} className="more">Spielseite ›</Link></div>;
  if (m.state !== "pre") return <div className="dt"><div className="note">Das Spiel läuft oder ist beendet. Die Vorab-Wahrscheinlichkeiten gelten nur vor Anpfiff.</div><Link href={`/spiel/${encodeURIComponent(m.id)}`} className="more">Spielseite ›</Link></div>;
  const md = m.model, mx = scoreMatrix(md.lh, md.la), mk = markets(mx);
  const scores = mx.flatMap((r, i) => r.map((p, j) => ({ i, j, p }))).sort((x, y) => y.p - x.p).slice(0, 5);
  const row = (k: string, v: number) => <div className="pr"><span>{k}</span><div className="bar"><i style={{ width: `${v * 100}%` }} /></div><b>{pct(v)}</b></div>;
  return (
    <div className="dt">
      <div className="mu" style={{ marginBottom: 8 }}><Badge t="BERECHNET" /> Erwartete Tore {md.lh.toFixed(1)} : {md.la.toFixed(1)} · Datenqualität {md.quality}</div>
      <h3>Wahrscheinlichste Ergebnisse</h3>
      <div className="chips">{scores.map((x) => <span key={`${x.i}${x.j}`} className="chip">{x.i}:{x.j} · {pct(x.p)}</span>)}</div>
      <h3>Tore &amp; Treffer</h3>
      {row("Über 1,5 Tore", mk.overUnder[1.5].over)}{row("Über 2,5 Tore", mk.overUnder[2.5].over)}{row("Über 3,5 Tore", mk.overUnder[3.5].over)}{row("Beide treffen", mk.btts.yes)}
      <h3>Ergebnis</h3>
      {row(`Sieg ${m.home}`, mk["1X2"].home)}{row("Unentschieden", mk["1X2"].draw)}{row(`Sieg ${m.away}`, mk["1X2"].away)}
      {md.scorers.length > 0 && <><h3>Torjäger <Badge t="GESCHÄTZT" /></h3>
        {md.scorers.map((x) => row(`${x.name} (${x.goals} Saisontore)`, x.p))}
        <div className="mu" style={{ fontSize: 12 }}>Grobe Schätzung aus dem Toranteil des besten Torschützen. Einsatzzeit, Elfmeter, Verletzung und Aufstellung sind nicht berücksichtigt.</div></>}
      <AskBtn m={m} /><Link href={`/spiel/${encodeURIComponent(m.id)}`} className="more">Alle Märkte ›</Link>
    </div>
  );
}
export function MatchRow({ m, showLeague = true }: { m: Match; showLeague?: boolean }) {
  const live = m.state === "in", done = m.state === "post", poll = shouldPoll(m.state, m.kickoff), ini = liveFrom(m);
  const pr = (k: string) => m.model?.picks.find((p) => p.pick === k)?.prob;
  const h = pr("Heimsieg"), d = pr("Unentschieden"), a = pr("Auswärtssieg");
  return (
    <details className="card mx">
      <summary>
        <div className="row"><b className="tm"><Logo src={m.homeLogo} />{m.home}</b><span style={{ display: "flex", alignItems: "center", gap: 2 }}>{poll ? <LiveClock initial={ini} kickoff={m.kickoff} when={whenOf(m.kickoff)} /> : live ? <span className="live">LIVE {m.clock}</span> : done ? <Badge t="ABGESCHLOSSEN" /> : <span className="mu">{whenOf(m.kickoff)}</span>}<SaveStar item={{ id: m.id, title: `${m.home} – ${m.away}`, kickoff: m.kickoff }} /></span></div>
        <div className="row"><b className="tm"><Logo src={m.awayLogo} />{m.away}</b>{poll ? <LiveScoreNum initial={ini} kickoff={m.kickoff} /> : m.state !== "pre" && <b className="score">{m.homeScore} : {m.awayScore}</b>}</div>
        {showLeague && <div className="mu" style={{ marginTop: 4 }}>{m.league}</div>}
        {m.state === "pre" && h !== undefined && d !== undefined && a !== undefined && (<>
          <div className="tri"><i style={{ width: `${h * 100}%` }} /><i style={{ width: `${d * 100}%` }} /><i style={{ width: `${a * 100}%` }} /></div>
          <div className="tl"><span>1 · {pct(h)}</span><span>X · {pct(d)}</span><span>2 · {pct(a)}</span></div>
        </>)}
      </summary>
      <MatchDetail m={m} />
    </details>
  );
}
