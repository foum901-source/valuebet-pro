import { cookies } from "next/headers";
import MyTips from "@/components/MyTips";
import { getLocalDay } from "@/lib/data";
import { one } from "@/lib/days";
import { toEv } from "@/lib/ev";
import { buildDemo } from "@/lib/demo";
import { isGuest } from "@/lib/guest";
import { logosOn } from "@/lib/media";
import { TZ_COOKIE, shiftYmd, validTz, ymdIn } from "@/lib/tz";
/** Meine Tipps: genau dieser Name in Navigation, Titel und Links. Ohne Wettbegriffe, Einsätze, Scheine oder Quoten. */
export default async function MeineTipps({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams, guest = await isGuest(), tz = validTz((await cookies()).get(TZ_COOKIE)?.value), now = new Date(), today = ymdIn(now, tz), logos = logosOn(guest);
  const days = await Promise.all([getLocalDay(today, tz), getLocalDay(shiftYmd(today, 1), tz)]);
  const real = days.flatMap((d) => d.matches.map((m) => toEv(m, m.asOf ?? "", { logos }))).filter((e) => e.state !== "post").sort((a, b) => (a.kickoff ?? "").localeCompare(b.kickoff ?? ""));
  // Gemerkte Demo-Events behalten ihren Stand aus dem Demo-Datensatz, damit die Liste auch für sie stimmt.
  return <MyTips upcoming={[...real, ...buildDemo(now).events]} tz={tz} nowIso={now.toISOString()} initial={one(sp.f)} />;
}
