import { notFound } from "next/navigation";
import { getToday, timeOf } from "@/lib/data";
import { Top, PickCard, MatchRow, Badge, pct } from "@/components/Ui";
export const revalidate = 120;
export default async function Spiel({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, t = await getToday(), m = t.matches.find((x) => x.id === decodeURIComponent(id));
  if (!m) notFound();
  const md = m.model;
  return (
    <>
      <Top updatedAt={t.updatedAt} />
      <div className="hero"><small>{m.league} · {timeOf(m.kickoff)}</small><h1>{m.home} – {m.away}</h1></div>
      <MatchRow m={m} />
      <h2>Modellanalyse</h2>
      {md ? (<>
        <div className="note" style={{ marginBottom: 10 }}><Badge t="BERECHNET" /> Poisson-Modell · erwartete Tore {md.lh.toFixed(2)} : {md.la.toFixed(2)} · Stichprobe {md.sample} Spiele · Datenqualität {md.quality}. Quelle: ESPN-Tabelle. Keine Berücksichtigung von Verletzungen, Aufstellung oder Form.</div>
        {md.picks.map((p) => <PickCard key={p.id} p={p} m={m} />)}
      </>) : <div className="note"><Badge t="NICHT VERFÜGBAR" /> Für dieses Spiel liegen keine Tabellenwerte vor, deshalb gibt es keine Modellrechnung.</div>}
      <div className="note" style={{ marginTop: 12 }}>Quoten: nicht angebunden. Manuelle Quoteneingabe und Value-Berechnung folgen im Value Scanner.</div>
    </>
  );
}
