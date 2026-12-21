import { ActivityBadge } from "@/components/social/Activity";
import { matchHref } from "@/lib/matchLink";
import Link from "@/components/Link";
import Refresh from "@/components/Refresh";
import type { RefreshMode } from "@/lib/refresh";
import { LEAGUES } from "@/lib/leagues";
import { LiveClock, LiveScoreNum } from "@/components/LiveScore";
import { liveFrom, shouldPoll } from "@/lib/live";
import Back from "@/components/Back";
import { BRAND } from "@/lib/brand";
import { Mark } from "@/components/SportIcon";
import { MenuButton } from "@/components/Shell";
import { SaveStar } from "@/components/Saved";
import { Match, Pick } from "@/lib/data";
import { LocalTime } from "@/components/LocalTime";
import { TeamStar } from "@/components/Teams";
import { QuoteCell } from "@/components/Schein";
import { klarheit, isTopspiel } from "@/lib/klarheit";
import { scoreMatrix, markets } from "@/lib/engine/poisson";
export const pct = (p: number) => `${(p * 100).toFixed(0)} %`;
export const LogoMark = () => <Mark className="v-mark" />;
/** Kopfzeile der Unterseiten: Zurück, Marke (nur schmal, breit steht sie in der Leiste), Datenstand und Menü. */
export function Top({ updatedAt, refresh = "normal" }: { updatedAt?: string; refresh?: RefreshMode }) {
  return <header className="v-bar"><Back /><Link href="/" className="brand" aria-label={`${BRAND.name}: zur Startseite`}><Mark className="" />{BRAND.name}</Link><span className="r"><Refresh at={updatedAt} mode={refresh} /><ActivityBadge /><MenuButton /></span></header>;
}
export const Badge = ({ t }: { t: "LIVE" | "BERECHNET" | "GESCHÄTZT" | "NICHT VERFÜGBAR" | "ABGESCHLOSSEN" }) => <span className={`chip ${t === "LIVE" ? "hoch" : ""}`}>{t}</span>;
export function PickCard({ p, m }: { p: Pick; m: Match }) {
  return (
    <Link href={matchHref(m)} className="card">
      <div className="mu">{m.home} – {m.away} · {m.league} · <LocalTime iso={m.kickoff} /></div>
      <div className="row"><div><span className="mu">{p.market}: </span><span className="pick">{p.pick}</span></div><span className="odds" title="Faire Modellquote, keine Buchmacherquote">{p.fair.toFixed(2)}</span></div>
      <div className="bar"><i style={{ width: `${p.prob * 100}%` }} /></div>
      <div className="row mu" style={{ marginTop: 6 }}><span><Badge t="BERECHNET" /> Modell {pct(p.prob)}</span><span>Datenqualität: {m.model?.quality}</span></div>
    </Link>
  );
}
const ymd8 = (iso: string) => iso.slice(0, 10).replaceAll("-", "");
const Logo = ({ src }: { src?: string }) => src ? <img src={src} alt="" width={22} height={22} loading="lazy" className="lg" /> : <span className="lg" />;
const AskBtn = ({ m }: { m: Match }) => <Link href={`/chat?spiel=${encodeURIComponent(m.id)}&d=${ymd8(m.kickoff)}&t=${encodeURIComponent(`${m.home} – ${m.away}`)}`} className="more">💬 Frag Tipster zu diesem Spiel ›</Link>;
function MatchDetail({ m }: { m: Match }) {
  if (!m.model) return <div className="dt"><div className="note"><Badge t="NICHT VERFÜGBAR" /> Für dieses Spiel gibt es keine Tabellenwerte (zum Beispiel Pokalspiel), deshalb keine Rechnung.</div><Link href={matchHref(m)} className="more">Spielseite ›</Link></div>;
  if (m.state !== "pre") return <div className="dt"><div className="note">Das Spiel läuft oder ist beendet. Die Vorab-Wahrscheinlichkeiten gelten nur vor Anpfiff.</div><Link href={matchHref(m)} className="more">Spielseite ›</Link></div>;
  if (m.model.kind === "basketball") {
    const b = m.model, row = (k: string, v: number) => <div className="pr"><span>{k}</span><div className="bar"><i style={{ width: `${v * 100}%` }} /></div><b>{pct(v)}</b></div>, ph = b.picks.find((p) => p.pick === "Heimsieg")?.prob ?? 0;
    return (<div className="dt">
      <div className="mu" style={{ marginBottom: 8 }}><Badge t="GESCHÄTZT" /> Erwartete Punkte {b.lh.toFixed(0)} : {b.la.toFixed(0)} · Gesamt (Schätzung) {(b.lh + b.la).toFixed(0)} · Datenqualität {b.quality}</div>
      <h3>Sieg (inkl. Verlängerung)</h3>{row(`Sieg ${m.home}`, ph)}{row(`Sieg ${m.away}`, 1 - ph)}
      <div className="mu" style={{ fontSize: 12 }}>Aus Saison-Punkteschnitt beider Teams, Heimvorteil und Streuung sind feste Annahmen. Verletzungen, Ausfälle und Rest-Tage fließen nicht ein. Modell nicht validiert.</div>
      <AskBtn m={m} /><Link href={matchHref(m)} className="more">Spielseite ›</Link></div>);
  }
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
      <AskBtn m={m} /><Link href={matchHref(m)} className="more">Alle Märkte ›</Link>
    </div>
  );
}
const ctry = (slug: string) => { const c = LEAGUES.find((l) => l.slug === slug)?.country; return c ? ` · ${c}` : ""; };
export function MatchRow({ m, showLeague = true }: { m: Match; showLeague?: boolean }) {
  const live = m.state === "in", done = m.state === "post", poll = shouldPoll(m.state, m.kickoff), ini = liveFrom(m);
  const pk = (k: string) => m.model?.picks.find((p) => p.pick === k);
  const H = pk("Heimsieg"), D = pk("Unentschieden"), A = pk("Auswärtssieg"), three = m.state === "pre" && !!H && !!D && !!A;
  const kl = klarheit(m.model), top = isTopspiel(m);
  const KL = { klar: "Modell sieht klares Bild", mittel: "Modell mäßig sicher", unsicher: "Modell unsicher" } as const;
  const status = poll ? <LiveClock initial={ini} kickoff={m.kickoff} when={<LocalTime iso={m.kickoff} mode="when" />} /> : live ? <span className="live">LIVE {m.clock}</span> : done ? <Badge t="ABGESCHLOSSEN" /> : <span className="mu"><LocalTime iso={m.kickoff} mode="when" /></span>;
  const title = `${m.home} – ${m.away}`;
  const col = (p: Pick) => <QuoteCell leg={{ id: m.id, title, pick: p.pick, odds: p.fair, kickoff: m.kickoff }}><b className="pc">{pct(p.prob)}</b><span className="q" title="Faire Modellquote (1 geteilt durch Wahrscheinlichkeit), keine Marktquote. Tippen legt den Ausgang auf den Schein.">{p.fair.toFixed(2)}</span></QuoteCell>;
  return (
    <details className={`card mx mc${three && kl ? ` k-${kl}` : ""}`}>
      <summary>
        <div className="mh"><span className="mu">{showLeague ? `${m.league}${ctry(m.slug)}` : ""}{top && <span className="topb">Topspiel</span>}</span><span style={{ display: "flex", alignItems: "center", gap: 2 }}>{status}<SaveStar item={{ id: m.id, title: `${m.home} – ${m.away}`, kickoff: m.kickoff }} /></span></div>
        {three ? (<>
          <div className="m3">
            <div className="c3t"><TeamStar team={m.home} /><Logo src={m.homeLogo} /><span>{m.home}</span></div>
            <div className="c3t mid"><span>Unentschieden</span></div>
            <div className="c3t"><TeamStar team={m.away} /><Logo src={m.awayLogo} /><span>{m.away}</span></div>
            {col(H!)}{col(D!)}{col(A!)}
          </div>
          <div className="tri"><i style={{ width: `${H!.prob * 100}%` }} /><i style={{ width: `${D!.prob * 100}%` }} /><i style={{ width: `${A!.prob * 100}%` }} /></div>
          <div className="mf"><span className={`kl kl-${kl ?? "none"}`}>{kl ? KL[kl] : "Keine Einordnung"}</span><span className="mu">Quote = faire Modellquote</span></div>
        </>) : (<>
          <div className="row"><b className="tm"><TeamStar team={m.home} /><Logo src={m.homeLogo} />{m.home}</b></div>
          <div className="row"><b className="tm"><TeamStar team={m.away} /><Logo src={m.awayLogo} />{m.away}</b>{poll ? <LiveScoreNum initial={ini} kickoff={m.kickoff} /> : m.state !== "pre" && <b className="score">{m.homeScore ?? "–"} : {m.awayScore ?? "–"}</b>}</div>
        </>)}
      </summary>
      <MatchDetail m={m} />
    </details>
  );
}
