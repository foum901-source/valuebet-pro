import Link from "next/link";
import { LEAGUES, getToday } from "@/lib/data";
import { Top } from "@/components/Ui";
export const revalidate = 120;
export default async function Ligen({ searchParams }: { searchParams: Promise<{ land?: string }> }) {
  const { land } = await searchParams, t = await getToday();
  const countries = [...new Set(LEAGUES.map((l) => l.country))], sel = land && countries.includes(land) ? land : countries[0];
  return (
    <>
      <Top updatedAt={t.updatedAt} />
      <h2 style={{ marginTop: 0 }}>Ligen</h2>
      <div className="scroll">{countries.map((c) => <Link key={c} href={`/ligen?land=${encodeURIComponent(c)}`} className={`pill ${c === sel ? "on" : ""}`}>{c}</Link>)}</div>
      {LEAGUES.filter((l) => l.country === sel).map((l) => (
        <Link key={l.slug} href={`/ligen/${l.slug}`} className="card row"><b>{l.name}</b><span className="mu">{t.matches.filter((m) => m.slug === l.slug).length} Spiele ›</span></Link>
      ))}
    </>
  );
}
