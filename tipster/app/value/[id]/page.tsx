import { viewAsFree } from "@/lib/viewServer";
import PremiumLock from "@/components/PremiumLock";
import { notFound } from "next/navigation";
import { fixtures, stakeOddsStamped } from "@/lib/providers/oddspapi";
import { analyse } from "@/lib/value";
import { Top, Badge, pct } from "@/components/Ui";
import Age from "@/components/Age";
import { LocalTime } from "@/components/LocalTime";
import { loadCalibration, saveTips, dbReady } from "@/lib/db";
export const revalidate = 1800;
export default async function ValueMatch({ params }: { params: Promise<{ id: string }> }) {
  if (await viewAsFree()) return <PremiumLock what="Marktquoten im Vergleich" />;
  const { id } = await params;
  const f = (await fixtures().catch(() => [])).find((x) => x.id === id);
  if (!f) notFound();
  let odds = null, err = "", fetchedAt: string | undefined;
  try { const r = await stakeOddsStamped(id); odds = r.odds; fetchedAt = r.fetchedAt; } catch (e) { err = (e as Error).message; }
  const cal = dbReady() ? await loadCalibration().catch(() => null) : null;
  const an = odds ? await analyse(f.home, f.away, odds, "eng.1", cal) : null;
  // Tipps mit positivem Value für das spätere Lernen speichern (doppelte werden ignoriert)
  if (an && dbReady()) await saveTips(an.rows.filter((r) => r.ev > 0.03).map((r) => ({ fixture_id: id, league: "eng.1", home: f.home, away: f.away, kickoff: f.start, market: r.market, selection: r.pick, odds: r.odds, model_prob: r.prob, ev: r.ev, stake_pct: null }))).catch(() => {});
  return (<>
    <Top refresh="off" />
    <div className="hero"><small>Marktquote · <LocalTime iso={f.start} mode="when" /></small><h1>{f.home} – {f.away}</h1></div>
    {fetchedAt && <div style={{ marginBottom: 8 }}><Age iso={fetchedAt} label="Marktquoten (via OddsPapi) abgerufen" maxMinutes={45} /></div>}
    {err && <div className="note"><Badge t="NICHT VERFÜGBAR" /> {err}</div>}
    {odds && !an?.rows.length && <div className="note"><Badge t="NICHT VERFÜGBAR" /> Für dieses Spiel gibt es Marktquoten, aber keine passenden Tabellenwerte für das Modell. Es werden daher keine Value-Werte berechnet.</div>}
    {an && an.rows.length > 0 && <>
      <div className="note" style={{ marginBottom: 10 }}><Badge t="BERECHNET" /> Modell (Poisson, erwartete Tore {an.model!.lh.toFixed(2)} : {an.model!.la.toFixed(2)}, Datenqualität {an.model!.quality}) im Vergleich zur Marktquote von Stake. Die Abweichung zeigt, wo das Modell die Wahrscheinlichkeit höher einschätzt als der Markt. Das ist eine Orientierung und keine Wettempfehlung. Das Modell kennt weder Verletzungen noch Aufstellung, kleine Abweichungen sind oft Modellfehler. Die Quoten werden höchstens alle 30 Minuten aktualisiert und können sich zwischenzeitlich bei Stake bereits verändert haben.</div>
      {an.rows.map((r) => (<div key={r.market + r.pick} className="card"><div className="row"><div><span className="mu">{r.market}: </span><span className="pick">{r.pick}</span></div><span className="odds">{r.odds.toFixed(2)}</span></div>
        <div className="row mu" style={{ marginTop: 6 }}><span>Modell {pct(r.prob)} · fair {(1 / r.prob).toFixed(2)}</span><b style={{ color: r.ev > 0 ? "var(--ac, #3ddc84)" : "inherit" }}>{r.ev > 0 ? "+" : ""}{(r.ev * 100).toFixed(1)} % Abweichung zum Markt</b></div></div>))}
      <h2>Buchmachermarge</h2>
      <div className="note">{Object.entries(an.margins).map(([k, v]) => `${k}: ${(v * 100).toFixed(1)} %`).join(" · ")}</div>
    </>}
  </>);
}
