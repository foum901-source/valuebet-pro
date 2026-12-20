import { cookies } from "next/headers";
import Today from "@/components/Today";
import DemoCenter from "@/components/DemoCenter";
import DemoPoster from "@/components/DemoPoster";
import { one } from "@/lib/days";
import { buildDemo } from "@/lib/demo";
import { SPORTS, parseSport, listInit } from "@/lib/sport";
import { TZ_COOKIE, validTz } from "@/lib/tz";
export const dynamic = "force-dynamic";
export const metadata = { title: "Demo-Sportabend", robots: { index: false, follow: false } };
/** Demo-Sportabend: derselbe Aufbau wie Heute, aber mit einem vollständig erfundenen Datensatz für alle sieben Sportarten. Dauerhaft als Demo gekennzeichnet. */
export default async function DemoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams, tz = validTz((await cookies()).get(TZ_COOKIE)?.value), now = new Date(), d = buildDemo(now), ids = new Set(d.events.map((e) => e.id));
  const sel = d.events.find((e) => e.id === one(sp.e)), main = d.events.find((e) => e.id === "demo:f6")!;
  return <Today events={d.events} tz={tz} nowIso={d.now} base="/demo" day="" days={[]} title="Sportabend" dateLabel="Demo" demo coverage={SPORTS.map((s) => s.key)} errors={[]}
    init={listInit((k) => one(sp[k]), ids)}
    variant={one(sp.variante) === "b" ? <DemoPoster e={main} tz={tz} /> : undefined}
    paneFor={sel?.id ?? null} pane={sel ? <DemoCenter key={sel.id} e={sel} d={d.details[sel.id]} card={d.card} events={d.events} archived={d.archived} tz={tz} nowIso={d.now} tab={one(sp.tab)} /> : null} />;
}
