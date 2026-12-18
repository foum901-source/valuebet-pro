import { notFound } from "next/navigation";
import { fixtures, stakeOdds } from "@/lib/providers/oddspapi";
import { analyse } from "@/lib/value";
import { Top, Badge, pct } from "@/components/Ui";
import { timeOf } from "@/lib/data";
export const revalidate = 10800;
export default async function ValueMatch({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = (await fixtures().catch(() => [])).find((x) => x.id === id);
  if (!f) notFound();
  let odds = null, err = "";
  try { odds = await stakeOdds(id); } catch (e) { err = (e as Error).message; }
  const an = odds ? await analyse(f.home, f.away, odds) : null;
  return (<>
    <Top />
    <div className="hero"><small>Stake · {timeOf(f.start)}</small><h1>{f.home} – {f.away}</h1></div>
    {err && <div className="note"><Badge t="NICHT VERFÜGBAR" /> {err}</div>}
    {odds && !an?.rows.length && <div className="note"><Badge t="NICHT VERFÜGBAR" /> Für dieses Spiel gibt es Stake-Quoten, aber keine passenden Tabellenwerte für das Modell. Es werden daher keine Value-Werte berechnet.</div>}
    {an && an.rows.length > 0 && <>
      <div className="note" style={{ marginBottom: 10 }}><Badge t="BERECHNET" /> Modell (Poisson, erwartete Tore {an.model!.lh.toFixed(2)} : {an.model!.la.toFixed(2)}, Datenqualität {an.model!.quality}) gegen Stake-Quote. Value = Modell × Quote − 1. Das Modell kennt weder Verletzungen noch Aufstellung und ist kein Garant: kleine Vorteile sind oft Modellfehler. Kelly-Vorschlag ist ein Viertel-Kelly.</div>
      {an.rows.map((r) => (<div key={r.market + r.pick} className="card"><div className="row"><div><span className="mu">{r.market}: </span><span className="pick">{r.pick}</span></div><span className="odds">{r.odds.toFixed(2)}</span></div>
        <div className="row mu" style={{ marginTop: 6 }}><span>Modell {pct(r.prob)} · fair {(1 / r.prob).toFixed(2)}</span><b style={{ color: r.ev > 0 ? "var(--ac, #3ddc84)" : "inherit" }}>{r.ev > 0 ? "+" : ""}{(r.ev * 100).toFixed(1)} % Value{r.kelly > 0 ? ` · Einsatz ${(r.kelly * 100).toFixed(1)} % der Bank` : ""}</b></div></div>))}
      <h2>Buchmachermarge</h2>
      <div className="note">{Object.entries(an.margins).map(([k, v]) => `${k}: ${(v * 100).toFixed(1)} %`).join(" · ")}</div>
    </>}
  </>);
}
