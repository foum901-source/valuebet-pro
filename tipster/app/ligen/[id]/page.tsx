import Link from "next/link";
import { notFound } from "next/navigation";
import { IS_DEMO, leagueOf, matches } from "@/lib/data";
import { Top, pct } from "@/components/Ui";
export default async function Liga({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = leagueOf(id);
  if (!l) notFound();
  const ms = matches.filter((m) => m.leagueId === id);
  return (
    <>
      <Top demo={IS_DEMO} />
      <h2 style={{ marginTop: 0 }}>{l.country} · {l.name}</h2>
      {ms.length === 0 && <div className="note">Heute keine Spiele.</div>}
      {ms.map((m) => {
        const b = [...m.tips].sort((a, c) => c.prob - a.prob)[0];
        return (
          <Link key={m.id} href={`/spiel/${m.id}`} className="card">
            <div className="row"><b>{m.home} – {m.away}</b><span className="mu">{m.kickoff}</span></div>
            {b && <div className="mu" style={{ marginTop: 4 }}>Beste KI-Option: <b style={{ color: "var(--tx)" }}>{b.pick}</b> ({b.market}) · {pct(b.prob)} · Quote {b.odds.toFixed(2)}</div>}
          </Link>
        );
      })}
    </>
  );
}
