"use client";
import Link from "@/components/Link";
import type { MouseEvent } from "react";
import { Crest } from "@/components/Crest";
import { SIcon } from "@/components/SportIcon";
import { isLive, isStale, lead, timeLabel, winner, type Ev } from "@/lib/sport";
import { timeIn } from "@/lib/tz";
import type { Track } from "@/lib/track";
export type RowProps = { e: Ev; tz: string; now: number; showComp?: boolean; sel?: boolean; flash?: boolean; fav?: boolean; track?: Track; onOpen?: (e: Ev, ev: MouseEvent) => void; onBell: (e: Ev) => void; onStar: (e: Ev) => void; onTipp?: (e: Ev) => void; label?: string; allActions?: boolean };
const stop = (ev: MouseEvent, f: () => void) => { ev.preventDefault(); ev.stopPropagation(); f(); };
/** Die eine Ergebniszeile für Heute, Live, Meine Tipps und Profile: Zeit oder Status, zwei klar zugeordnete Teilnehmer mit Wappen, rechts die Ergebnisse, getrennt davon Stern und Glocke. */
export function EventRow({ e, tz, now, showComp, sel, flash, fav, track, onOpen, onBell, onStar, onTipp, label, allActions }: RowProps) {
  const tl = timeLabel(e, (i) => timeIn(i, tz)), ld = lead(e), win = winner(e), stale = isStale(e, now), scored = isLive(e) || e.state === "post";
  const sub = stale ? "verzögert" : tl.sub, meta = [showComp ? e.comp : null, showComp ? e.sub ?? e.country : e.sub, e.top ? "Topspiel" : null].filter(Boolean).join(" · ");
  const side = (k: "a" | "b") => {
    const s = e[k], st = ld === k ? "up" : ld === "a" || ld === "b" ? "down" : "", word = st === "up" ? "Führt" : "Liegt zurück";
    return (<span className={`er-s${st ? ` ${st}` : ""}${win && win !== k ? " lose" : ""}`}><Crest name={s.name} logo={s.logo} /><span className="nm">{s.name}</span>{st && <span className="tag">{word}</span>}
      {scored && e.sport !== "mma" && e.sport !== "boxen" && <b className="sc">{s.score ?? "–"}{st && <span className="sr"> ({word.toLowerCase()})</span>}</b>}</span>);
  };
  return (<li className={`er${isLive(e) ? " is-live" : ""}${stale ? " is-stale" : ""}${sel ? " is-sel" : ""}${flash ? " is-flash" : ""}`} data-sport={e.sport} data-id={e.id}>
    <Link className="er-a" href={e.href} prefetch={false} onClick={(ev) => onOpen?.(e, ev)} aria-current={sel ? "true" : undefined}>
      <span className="er-t"><b>{tl.main}</b>{sub && <small>{sub}</small>}</span>
      <span className="er-m">
        {meta && <span className="er-c">{showComp && <SIcon n={e.sport} />}{meta}{fav ? " · Dein Team" : ""}</span>}
        {e.solo ? <><span className="er-s er-solo"><span className="nm">{e.a.name}</span></span><span className="er-n">{e.b.name}</span></> : <>{side("a")}{side("b")}</>}
        {e.note && <span className={`er-n nt${isLive(e) ? " hot" : ""}`}>{e.note}</span>}
        {label && <span className="er-n" style={{ color: "var(--tx)", fontWeight: 600 }}>{label}</span>}
      </span>
    </Link>
    <span className="er-x">
      {onTipp && <button type="button" className={`ib${track?.tipp ? " on" : ""}`} aria-pressed={!!track?.tipp} aria-label={`${e.a.name}${e.solo ? "" : ` gegen ${e.b.name}`}: ${track?.tipp ? `dein Tipp ${track.tipp}` : "Tipp abgeben"}`} onClick={(ev) => stop(ev, () => onTipp(e))}><SIcon n="check" /></button>}
      <button type="button" className={`ib${allActions ? "" : " star"}${track?.star ? " on" : ""}`} aria-pressed={!!track?.star} aria-label={`${e.a.name}${e.solo ? "" : ` gegen ${e.b.name}`}: ${track?.star ? "Stern entfernen" : "als Favorit merken"}`} onClick={(ev) => stop(ev, () => onStar(e))}><SIcon n="stern" fill={!!track?.star} /></button>
      <button type="button" className={`ib${track?.bell ? " on" : ""}`} aria-pressed={!!track?.bell} aria-label={`${e.a.name}${e.solo ? "" : ` gegen ${e.b.name}`}: ${track?.bell ? "Glocke aus" : "mit Glocke verfolgen"}`} onClick={(ev) => stop(ev, () => onBell(e))}><SIcon n="glocke" fill={!!track?.bell} /></button>
    </span>
  </li>);
}
