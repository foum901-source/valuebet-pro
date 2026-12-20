import { cookies } from "next/headers";
import Today from "@/components/Today";
import { parseSport, listInit } from "@/lib/sport";
import MatchPane from "@/components/MatchPane";
import { getDay, type Match } from "@/lib/data";
import { one } from "@/lib/days";
import { sourceOf, toEv, loadErrors } from "@/lib/ev";
import { freshen } from "@/lib/fresh";
import { isGuest } from "@/lib/guest";
import { logosOn } from "@/lib/media";
import { TZ_COOKIE, validTz } from "@/lib/tz";
export const dynamic = "force-dynamic";
const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10).replaceAll("-", "");
/** Live-Center: unabhängig vom gewählten Tag. Laufende Spiele kommen frisch von der Quelle, dazu die Starts der nächsten Stunden. Auf breiten Bildschirmen rechts das geöffnete Spiel oder bis zu vier Spiele parallel. */
export default async function Live({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams, guest = await isGuest(), tz = validTz((await cookies()).get(TZ_COOKIE)?.value), now = Date.now();
  const days = await Promise.all([ymd(now - 86400e3), ymd(now), ymd(now + 86400e3)].map((d) => getDay(d)));
  const seen = new Set<string>(), all: Match[] = days.flatMap((d) => d.matches).filter((m) => !seen.has(m.id) && !!seen.add(m.id));
  const fr = await freshen(all, now), near = fr.matches.filter((m) => m.state === "in" || (m.state === "pre" && Date.parse(m.kickoff) > now - 4 * 3600e3 && Date.parse(m.kickoff) < now + 8 * 3600e3));
  const logos = logosOn(guest), events = near.map((m) => toEv(m, fr.at.get(m.id) ?? m.asOf ?? "", { logos })), ids = new Set(events.map((e) => e.id));
  const sel = one(sp.e) ? near.find((m) => m.id === one(sp.e)) : undefined, errs = [...new Set(days.flatMap((d) => d.errors))];
  return <Today events={events} tz={tz} nowIso={new Date(now).toISOString()} base="/live" day="" days={[]} title="Live" dateLabel="Was gerade läuft" lockLive coverage={["fussball", "eishockey", "basketball"]}
    errors={loadErrors(errs)} liveDown={fr.down}
    init={listInit((k) => one(sp[k]), ids, true)}
    paneFor={sel?.id ?? null} pane={sel ? <MatchPane m={sel} stand={`Tabelle von ${sourceOf(sel.slug)}, aus dem Zwischenspeicher, stündlich erneuert`} /> : null} />;
}
