import Link from "@/components/Link";
import type { Ev } from "@/lib/sport";
import { timeIn } from "@/lib/tz";
/** Entwurf B für den Vergleich: ein einziges redaktionelles Kampfplakat über der Liste. Nur über ?variante=b in der Demo sichtbar, kein dauerhaftes zweites Design. */
export default function DemoPoster({ e, tz }: { e: Ev; tz: string }) {
  return (<Link href={e.href} prefetch={false} className="vh fight" data-sport={e.sport} style={{ display: "block", color: "var(--tx)" }}>
    <div className="vh-meta"><span className="c">{e.comp} · {e.country}</span><span className="stf">{e.kickoff ? `ca. ${timeIn(e.kickoff, tz)} · geschätzt` : "Zeit offen"}</span></div>
    <div className="vh-row" style={{ padding: "8px 0 4px" }}><div className="vh-team"><b>{e.a.name}</b></div><div className="vh-score pre"><span>gegen</span></div><div className="vh-team"><b>{e.b.name}</b></div></div>
    <div className="vh-sub" style={{ margin: 0 }}>{e.sub}</div></Link>);
}
