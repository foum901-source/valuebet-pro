import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { Top } from "@/components/Ui";
import DemoCenter from "@/components/DemoCenter";
import { one } from "@/lib/days";
import { buildDemo } from "@/lib/demo";
import { TZ_COOKIE, validTz } from "@/lib/tz";
export const dynamic = "force-dynamic";
export const metadata = { title: "Demo-Sportabend", robots: { index: false, follow: false } };
export default async function DemoEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params, sp = await searchParams, tz = validTz((await cookies()).get(TZ_COOKIE)?.value), d = buildDemo(new Date());
  const e = /^[a-z0-9-]{1,20}$/.test(id) ? d.events.find((x) => x.id === `demo:${id}`) : undefined;
  if (!e) notFound();
  return (<><Top /><div className="v-demo">Demo · Beispieldaten. Alle Paarungen, Personen und Stände sind erfunden.</div>
    <DemoCenter e={e} d={d.details[e.id]} card={d.card} events={d.events} archived={d.archived} tz={tz} nowIso={d.now} head tab={one(sp.tab)} /></>);
}
