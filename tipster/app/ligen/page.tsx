import Link from "next/link";
import { IS_DEMO, leagues, matches } from "@/lib/data";
import { Top } from "@/components/Ui";
export default async function Ligen({ searchParams }: { searchParams: Promise<{ land?: string }> }) {
  const { land } = await searchParams;
  const countries = [...new Set(leagues.map((l) => l.country))];
  const sel = land && countries.includes(land) ? land : countries[0];
  return (
    <>
      <Top demo={IS_DEMO} />
      <h2 style={{ marginTop: 0 }}>Ligen</h2>
      <div className="scroll">{countries.map((c) => <Link key={c} href={`/ligen?land=${encodeURIComponent(c)}`} className={`pill ${c === sel ? "on" : ""}`}>{c}</Link>)}</div>
      {leagues.filter((l) => l.country === sel).map((l) => {
        const k = matches.filter((m) => m.leagueId === l.id).length;
        return (<Link key={l.id} href={`/ligen/${l.id}`} className="card row"><b>{l.name}</b><span className="mu">{k} Spiele heute ›</span></Link>);
      })}
    </>
  );
}
