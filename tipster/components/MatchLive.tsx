"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MatchHead } from "@/components/MatchHead";
import { useLiveMap } from "@/components/LiveScore";
import { useActions } from "@/components/useTrack";
import { useNow } from "@/components/Viewer";
import { applyLive } from "@/lib/ev";
import { LIVE_ID, shouldPoll } from "@/lib/live";
import { isLive, type Ev } from "@/lib/sport";
import { SEEN_KEY, changesSince, firstSummary, parseSeen, putSeen, seenOf, type Change, type Now, type Seen } from "@/lib/visit";
type TlEv = { min: string; label: string; player?: string; side?: "home" | "away" | null; shootout?: boolean };
/** "Was habe ich verpasst?": Änderungen seit dem letzten Besuch dieses Events auf diesem Gerät. Beim ersten Besuch eine kurze belegte Zusammenfassung. */
export function Since({ id, cur, tz, anchor }: { id: string; cur: Now; tz: string; anchor?: string }) {
  const [prev, setPrev] = useState<Seen | null | undefined>(undefined);
  const sig = `${cur.state}|${cur.a}|${cur.b}|${cur.events?.length ?? 0}`;
  useEffect(() => { try { setPrev(parseSeen(localStorage.getItem(SEEN_KEY))[id] ?? null); } catch { setPrev(null); } }, [id]);
  // Der neue Besuch wird erst nach kurzer Zeit eingetragen (wer nur durchblättert, verliert die Meldung nicht) und bei jeder Änderung während des Besuchs fortgeschrieben.
  useEffect(() => { if (prev === undefined) return; const t = setTimeout(() => { try { localStorage.setItem(SEEN_KEY, JSON.stringify(putSeen(parseSeen(localStorage.getItem(SEEN_KEY)), id, seenOf(cur, new Date().toISOString())))); } catch { /* ohne Speicher gibt es beim nächsten Mal wieder die Zusammenfassung */ } }, 2500); return () => clearTimeout(t); }, [id, sig, prev]); // eslint-disable-line react-hooks/exhaustive-deps
  if (prev === undefined) return <section className="v-box" aria-busy="true"><h3>Was habe ich verpasst?</h3><div className="mu">Lädt …</div></section>;
  const ch: Change[] = changesSince(prev, cur), when = prev ? new Date(prev.at).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: tz }) : "";
  return (<section className="v-box"><h3>Was habe ich verpasst?</h3>
    {!prev ? <div><span className="sp">{firstSummary(cur)}</span><div className="v-src">Erster Besuch auf diesem Gerät. Ab jetzt siehst du hier, was sich seit deinem letzten Besuch geändert hat.</div></div>
      : ch.length ? <>{ch.map((c, i) => <a key={i} href={anchor} className="v-since sp" style={{ color: "inherit" }}><span className="t">{c.t || "•"}</span><span>{c.text}</span></a>)}<div className="v-src">Seit deinem letzten Besuch ({when} Uhr). Beobachtete Änderungen aus den Daten der Quelle, ohne Deutung.</div></>
        : <div className="mu">Seit deinem letzten Besuch ({when} Uhr) hat sich nichts geändert.</div>}
  </section>);
}
/** Kopf des Match Centers mit laufender Aktualisierung, Stern und Glocke, darunter "Was habe ich verpasst?". */
export default function MatchLive({ e: e0, tz, nowIso, events, source, hrefA, hrefB }: { e: Ev; tz: string; nowIso: string; events?: TlEv[]; source?: string; hrefA?: string; hrefB?: string }) {
  const now = useNow(Date.parse(nowIso)), { track, onBell, onStar } = useActions();
  const poll = !e0.demo && !!e0.kickoff && LIVE_ID.test(e0.id) && shouldPoll(e0.state === "pre" ? "pre" : isLive(e0) ? "in" : "post", e0.kickoff, now);
  const live = useLiveMap(useMemo(() => (poll ? [{ id: e0.id, kickoff: e0.kickoff! }] : []), [poll, e0.id, e0.kickoff]));
  const s = live.get(e0.id), e = s ? applyLive(e0, s) : e0;
  // Ändert sich der Stand oder die Phase gegenüber dem geladenen Stand, holt die Seite Verlauf, Abschnitte und Statistik neu (höchstens alle 20 Sekunden, höchstens 40-mal je Aufruf).
  const router = useRouter(), sig = (x: Ev) => `${x.state}|${x.a.score}|${x.b.score}|${x.seg ?? ""}`, lastRefresh = useRef(0), count = useRef(0), cur = sig(e), base = sig(e0);
  useEffect(() => { if (cur === base || count.current >= 40 || Date.now() - lastRefresh.current < 20000) return; lastRefresh.current = Date.now(); count.current++; router.refresh(); }, [cur, base, router]);
  return (<>
    <MatchHead e={e} tz={tz} now={now} source={source} track={track?.[e.id]} onBell={onBell} onStar={onStar} teamHref={(k) => (k === "a" ? hrefA : hrefB)} />
    <Since id={e.id} tz={tz} anchor="#verlauf" cur={{ state: e.state, a: e.a.score, b: e.b.score, names: [e.a.name, e.b.name], end: e.end, events, note: e.sport === "mma" || e.sport === "boxen" || e.sport === "tennis" ? e.note : undefined }} />
  </>);
}
