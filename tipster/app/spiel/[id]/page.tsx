import { notFound } from "next/navigation";
import { IS_DEMO, matchOf, leagueOf } from "@/lib/data";
import { Top, TipCard } from "@/components/Ui";
export default async function Spiel({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = matchOf(id);
  if (!m) notFound();
  return (
    <>
      <Top demo={IS_DEMO} />
      <div className="hero"><small>{leagueOf(m.leagueId)?.name} · {m.kickoff}</small><h1>{m.home} – {m.away}</h1><p>Alle KI-Optionen für dieses Spiel</p></div>
      <h2>Tipps</h2>
      {m.tips.map((t) => (<div key={t.id}><TipCard tip={t} showMatch={false} /><div className="note" style={{ margin: "-4px 0 12px" }}>{t.why}</div></div>))}
    </>
  );
}
