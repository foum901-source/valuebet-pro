"use client";
import Link from "@/components/Link";
import type { ReactNode } from "react";
import { Crest } from "@/components/Crest";
import { SIcon } from "@/components/SportIcon";
import { isLive, isStale, lead, phaseText, timeLabel, winner, type Ev } from "@/lib/sport";
import { timeIn, whenIn } from "@/lib/tz";
import type { Track } from "@/lib/track";
export type HeadProps = { e: Ev; tz: string; now: number; track?: Track; onBell?: (e: Ev) => void; onStar?: (e: Ev) => void; source?: string; children?: ReactNode; teamHref?: (side: "a" | "b") => string | undefined; small?: boolean };
/** Kopf des Match Centers: Beteiligte, Stand, richtige Spielphase und Datenstand. Führung zusätzlich als Text und Symbol, nie nur als Farbe. */
export function MatchHead({ e, tz, now, track, onBell, onStar, source, children, teamHref, small }: HeadProps) {
  const ld = lead(e), win = winner(e), stale = isStale(e, now), fight = e.sport === "mma" || e.sport === "boxen", scored = isLive(e) || e.state === "post";
  const tl = timeLabel(e, (i) => timeIn(i, tz)), ph = phaseText(e);
  const flag = e.state === "live" ? `Live${ph ? ` · ${ph}` : ""}` : e.state === "pause" ? `Pause${e.seg && e.seg !== "Pause" ? ` · ${e.seg}` : ""}` : e.state === "post" ? `Beendet${e.end ? ` · ${e.end}` : ""}` : e.state === "verlegt" ? "Verlegt" : e.state === "abgesagt" ? `Abgesagt${e.end ? ` · ${e.end}` : ""}`
    : e.timeKind === "bestaetigt" && e.kickoff ? whenIn(e.kickoff, tz, new Date(now)) : e.timeKind === "geschaetzt" && e.kickoff ? `ca. ${timeIn(e.kickoff, tz)} · geschätzt` : e.timeKind === "anschluss" ? "Im Anschluss" : "Zeit offen";
  const at = Number.isFinite(Date.parse(e.asOf)) ? new Date(e.asOf).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: tz }) : "";
  const team = (k: "a" | "b") => {
    const s = e[k], st = ld === k ? "up" : ld === "a" || ld === "b" ? "down" : ld === "tie" ? "tie" : "", href = teamHref?.(k);
    const inner = <><Crest name={s.name} logo={s.logo} size={small ? "md" : "lg"} /><b>{s.name}</b></>;
    return (<div className="vh-team">{href ? <Link href={href} prefetch={false}>{inner}</Link> : inner}
      {st && <span className={`vh-st ${st}`}>{st === "up" ? "▲ Führt" : st === "down" ? "▼ Liegt zurück" : "Gleichstand"}</span>}
      {win === k && <span className="vh-st tie">Sieg</span>}</div>);
  };
  return (<section className={`vh${fight ? " fight" : ""}`} data-sport={e.sport} aria-label={e.solo ? e.a.name : `${e.a.name} gegen ${e.b.name}`}>
    <div className="vh-meta"><SIcon n={e.sport} /><span className="c">{[e.comp, e.country].filter(Boolean).join(" · ")}</span><span className={`stf${isLive(e) ? " is-live" : e.state === "post" || e.state === "verlegt" || e.state === "abgesagt" ? " mute" : ""}`}>{flag}</span></div>
    {e.solo ? <div className="vh-row" style={{ gridTemplateColumns: "minmax(0,1fr)" }}><div className="vh-team"><b style={{ font: "italic 700 28px/1.05 var(--f-disp)" }}>{e.a.name}</b><span className="mu">{e.b.name}</span></div></div>
      : <div className="vh-row">{team("a")}
        <div className={`vh-score${scored && !fight ? "" : " pre"}`}>{scored && !fight ? <><span className="n">{e.a.score ?? "–"}</span><span className="sep">:</span><span className="n">{e.b.score ?? "–"}</span></> : fight ? <span>gegen</span> : <span>{e.state === "pre" ? tl.main : "–"}</span>}</div>
        {team("b")}</div>}
    {e.sub && <div className="vh-sub">{e.sub}</div>}
    {e.rec && <div className="vh-sub">Kampfbilanz (Siege-Niederlagen-Unentschieden): {e.a.name} {e.rec[0] ?? "–"} · {e.b.name} {e.rec[1] ?? "–"}</div>}
    {(e.sport === "mma" || e.sport === "boxen" || e.sport === "tennis") && e.note && e.state !== "pre" && <div className="vh-sub" style={{ color: "var(--tx)", fontWeight: 600 }}>{e.sport === "tennis" ? `Sätze: ${e.note}` : e.note}</div>}
    {stale && <div className="vh-sub" style={{ color: "var(--warn)", fontWeight: 600 }}>{at ? "Daten verzögert: Der letzte Stand ist älter als drei Minuten." : "Daten verzögert: Die Abrufzeit des Stands ist unbekannt."}</div>}
    {children}
    <div className="vh-foot"><span className="sp">{e.demo ? "Demo · Beispieldaten" : at ? `${isLive(e) ? "Stand" : "Abgerufen"} ${at} Uhr${source ? ` · Quelle ${source}` : ""}` : `${source ? `Quelle ${source} · ` : ""}Abrufzeit unbekannt`}</span>
      {onStar && <button type="button" className={`ib${track?.star ? " on" : ""}`} aria-pressed={!!track?.star} aria-label={track?.star ? "Stern entfernen" : "Als Favorit merken"} onClick={() => onStar(e)}><SIcon n="stern" fill={!!track?.star} /></button>}
      {onBell && <button type="button" className={`ib${track?.bell ? " on" : ""}`} aria-pressed={!!track?.bell} aria-label={track?.bell ? "Glocke aus" : "Mit Glocke verfolgen"} onClick={() => onBell(e)}><SIcon n="glocke" fill={!!track?.bell} /></button>}</div>
  </section>);
}
