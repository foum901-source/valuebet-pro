import { notFound } from "next/navigation";
import { LEAGUES, getToday } from "@/lib/data";
import { Top, MatchRow } from "@/components/Ui";
export const revalidate = 120;
export default async function Liga({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, l = LEAGUES.find((x) => x.slug === slug);
  if (!l) notFound();
  const t = await getToday(), ms = t.matches.filter((m) => m.slug === slug);
  return (<><Top updatedAt={t.updatedAt} /><h2 style={{ marginTop: 0 }}>{l.country} · {l.name}</h2>{ms.length ? ms.map((m) => <MatchRow key={m.id} m={m} />) : <div className="note">Keine Spiele im Zeitraum oder Quelle nicht erreichbar.</div>}</>);
}
