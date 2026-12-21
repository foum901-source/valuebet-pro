"use client";
// Community direkt unter den Spielinformationen (V7.1/V7.2): Diskussion mit Sortierung (Beliebt, Neueste, Live), Beiträge und Fan-Duelle zum Spiel.
// Funktioniert für jede Sportart und auch ohne einen einzigen Kommentar.
import { useState } from "react";
import Thread from "@/components/social/Thread";
import Link from "@/components/Link";
import { Composer, Feed } from "@/components/social/Post";
export default function MatchCommunity({ fixture, home, away, state, noDraw, dayHint }: { fixture: string; home: string; away: string; state: "pre" | "in" | "post"; noDraw: boolean; dayHint: string }) {
  const [k, setK] = useState(0), [nick, setNick] = useState<string | null | undefined>(undefined), [open, setOpen] = useState(false);
  return <section className="v-mc" aria-labelledby="kommentare">
    <h2 className="v-h2" id="kommentare">Was sagst du zum Spiel?</h2>
    <Thread fixture={fixture} live={state === "in"} title={`Diskussion ${home} gegen ${away}`} share={`/spiel/${encodeURIComponent(fixture)}#kommentare`} />
    <div className="row"><h3 className="v-h3">Beiträge und Fan-Duelle zum Spiel</h3>{!open && nick === null && <Link href="/profil#name" className="v-act">Name wählen, dann mitreden</Link>}{!open && nick && <button type="button" className="v-act" onClick={() => setOpen(true)}>{state === "pre" ? "Fan-Duell oder Beitrag starten" : "Beitrag schreiben"}</button>}</div>
    {open && <Composer nick={nick} fixture={fixture} prompt={state === "pre" ? `Deine These zu ${home} gegen ${away}?` : `Was sagst du zu ${home} gegen ${away}?`} duel={state === "pre" ? { home, away, noDraw } : undefined} dayHint={dayHint} onPosted={() => { setK(k + 1); setOpen(false); }} />}
    <Feed key={k} fixture={fixture} onNick={setNick} emptyText="" />
  </section>;
}
