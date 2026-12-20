import { Suspense } from "react";
import { cookies } from "next/headers";
import Today from "@/components/Today";
import { parseSport, listInit } from "@/lib/sport";
import MatchPane from "@/components/MatchPane";
import NewsStrip from "@/components/NewsStrip";
import { getLocalDay, type Match } from "@/lib/data";
import { dayChips, dayTitle, one } from "@/lib/days";
import { sourceOf, toEv, loadErrors } from "@/lib/ev";
import { freshen } from "@/lib/fresh";
import { isGuest } from "@/lib/guest";
import { isTopspiel } from "@/lib/klarheit";
import { logosOn } from "@/lib/media";
import { TZ_COOKIE, shiftYmd, validTz, ymdIn } from "@/lib/tz";
type SP = Record<string, string | string[] | undefined>;
/** Heute: der Sporttag als erste Ansicht. Die Daten des Tages kommen einmal vom Server; Sportart, Live, Favoriten, Suche und Sortierung wirken danach sofort im Browser. */
export default async function Home({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams, guest = await isGuest(), tz = validTz((await cookies()).get(TZ_COOKIE)?.value), now = new Date(), today = ymdIn(now, tz);
  const days = dayChips(today), day = days.some((c) => c.key === one(sp.d)) ? one(sp.d)! : today;
  const t = await getLocalDay(day, tz), near = [-1, 0, 1].some((n) => shiftYmd(today, n) === day);
  const fr = near ? await freshen(t.matches, now.getTime()) : { matches: t.matches, at: new Map<string, string>(), down: false };
  const logos = logosOn(guest), events = fr.matches.map((m) => toEv(m, fr.at.get(m.id) ?? m.asOf ?? "", { logos, top: m.state === "pre" && isTopspiel(m) }));
  const sel: Match | undefined = one(sp.e) ? fr.matches.find((m) => m.id === one(sp.e)) : undefined, ids = new Set(events.map((e) => e.id));
  return <Today events={events} tz={tz} nowIso={now.toISOString()} base="/" day={day} days={days} {...dayTitle(day, today)} coverage={["fussball", "eishockey", "basketball"]}
    errors={loadErrors(t.errors)} liveDown={fr.down}
    init={listInit((k) => one(sp[k]), ids)}
    paneFor={sel?.id ?? null} pane={sel ? <MatchPane m={sel} stand={`Tabelle von ${sourceOf(sel.slug)}, aus dem Zwischenspeicher, stündlich erneuert`} /> : null}
    footer={<Suspense fallback={null}><NewsStrip /></Suspense>} />;
}
