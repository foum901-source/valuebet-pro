"use client";
import { useMemo } from "react";
import { EventRow } from "@/components/EventRow";
import { useLiveMap } from "@/components/LiveScore";
import { useActions } from "@/components/useTrack";
import { useNow } from "@/components/Viewer";
import { applyLive } from "@/lib/ev";
import { LIVE_ID, shouldPoll } from "@/lib/live";
import { isLive, type Ev } from "@/lib/sport";
export type ListBlock = { key: string; label: string; items: Ev[] };
/** Eine fertige Liste von Events in Blöcken (zum Beispiel nach Tagen), mit derselben Zeile wie in Heute, Glocke und Stern und laufender Aktualisierung. */
export default function EventList({ blocks, tz, nowIso, showComp }: { blocks: ListBlock[]; tz: string; nowIso: string; showComp?: boolean }) {
  const now = useNow(Date.parse(nowIso)), { track, onBell, onStar } = useActions();
  const pollKey = blocks.flatMap((b) => b.items).filter((e) => !e.demo && e.kickoff && LIVE_ID.test(e.id) && shouldPoll(e.state === "pre" ? "pre" : isLive(e) ? "in" : "post", e.kickoff, now)).slice(0, 30).map((e) => `${e.id}|${e.kickoff}`).join(",");
  const live = useLiveMap(useMemo(() => (pollKey ? pollKey.split(",").map((p) => { const [id, kickoff] = p.split("|"); return { id, kickoff }; }) : []), [pollKey]));
  return <>{blocks.map((b) => <section key={b.key} className="v-blk" aria-label={b.label}><div className="v-blk-h">{b.label}<span className="n">{b.items.length}</span></div><ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
    {b.items.map((e0) => { const s = live.get(e0.id), e = s ? applyLive(e0, s) : e0; return <EventRow key={e.id} e={e} tz={tz} now={now} showComp={showComp} track={track?.[e.id]} onBell={onBell} onStar={onStar} />; })}</ul></section>)}</>;
}
