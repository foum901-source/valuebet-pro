"use client";
// Creator: Entdecken (echte Creator-Profile mit Followern), Bewerbung, Dashboard für Creator. Bezahlte Kanäle sind aus.
import { useCallback, useEffect, useState } from "react";
import Link from "@/components/Link";
import { toast } from "@/components/Viewer";
import { Avatar, api } from "@/components/social/ui";
type C = { nick: string; avatar: string | null; verified: boolean; bio: string | null; sport: string[]; follower: number };
type D = { rolle: string | null; verifiziert: boolean; bewerbung: { status: string; note: string | null; at: string } | null; dashboard: { follower: number; beitraege30: number; reaktionen30: number; kommentare30: number; erreichtePersonen30: number } | null; creator: C[] };
const ST: Record<string, string> = { pending: "wird geprüft", approved: "angenommen", rejected: "abgelehnt" };
export default function CreatorHub() {
  const [d, setD] = useState<D | null>(null), [err, setErr] = useState(false), [f, setF] = useState({ name: "", sport: "", channel: "", sample: "", wish: "", contact: "" }), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const load = useCallback(async () => { const r = await api<D>("/api/creator"); if (r.ok) setD(r.j); else setErr(true); }, []);
  useEffect(() => { load(); }, [load]);
  if (err) return <div className="note">Der Creator-Bereich ist gerade nicht erreichbar.</div>;
  if (!d) return <div className="v-skel big" />;
  const apply = async () => { setBusy(true); setMsg(""); const r = await api("/api/creator", "POST", { a: "apply", ...f }); setBusy(false); if (r.ok) { toast("Bewerbung gesendet"); load(); } else setMsg(r.j.text ?? "Nicht gesendet."); };
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return <>
    {d.dashboard && <section className="v-box"><h2 className="v-h2">Dein Creator-Dashboard{d.verifiziert ? " · verifiziert" : ""}</h2><p className="mu">Letzte 30 Tage, aus gespeicherten Interaktionen.</p>
      <div className="v-kpis"><div><b className="v-num">{d.dashboard.follower}</b><span>Follower</span></div><div><b className="v-num">{d.dashboard.beitraege30}</b><span>Beiträge</span></div><div><b className="v-num">{d.dashboard.erreichtePersonen30}</b><span>erreichte Personen</span></div><div><b className="v-num">{d.dashboard.reaktionen30}</b><span>Reaktionen</span></div><div><b className="v-num">{d.dashboard.kommentare30}</b><span>Kommentare</span></div></div>
      <p className="mu">Deine Seite: <Link href="/profil">Profil</Link>. Eigene Community: <Link href="/gruppen">Gruppe gründen</Link> und den Einladungslink teilen.</p></section>}
    <h2 className="v-h2">Creator entdecken</h2>
    {d.creator.length ? <div className="v-glist">{d.creator.map((c) => <Link key={c.nick} href={`/u/${encodeURIComponent(c.nick)}`} className="v-gcard"><Avatar nick={c.nick} avatar={c.avatar} size={48} /><span><b>{c.nick}{c.verified ? <span className="v-ver">✓</span> : null}</b><small className="mu">{c.follower} Follower</small>{c.bio && <small className="d">{c.bio}</small>}</span></Link>)}</div>
      : <p className="v-empty">Noch keine Creator auf ValueBet. Bewirb dich als Erste oder Erster.</p>}
    {d.rolle !== "creator" && <section className="v-box" aria-label="Creator-Bewerbung"><h2 className="v-h2">Werde Teil unserer Sport-Community</h2>
      <p className="mu">Auch kleinere Creator sind willkommen. Eine normale Community gründet jeder selbst; die Bewerbung ist für das Creator-Profil und die spätere Verifizierung.</p>
      {d.bewerbung?.status === "pending" ? <div className="note">Deine Bewerbung vom {new Date(d.bewerbung.at).toLocaleDateString("de-DE")} wird geprüft.</div> : <>
        {d.bewerbung && <div className="note">Letzte Bewerbung: {ST[d.bewerbung.status]}{d.bewerbung.note ? ` · ${d.bewerbung.note}` : ""}</div>}
        <label className="v-field"><span>Name</span><input value={f.name} onChange={set("name")} maxLength={60} /></label>
        <label className="v-field"><span>Sportbereich</span><input value={f.sport} onChange={set("sport")} maxLength={60} placeholder="z. B. Bundesliga-Taktik, UFC" /></label>
        <label className="v-field"><span>Social-Media-Kanal (optional)</span><input value={f.channel} onChange={set("channel")} maxLength={200} placeholder="z. B. youtube.com/@deinkanal" /></label>
        <label className="v-field"><span>Beispielinhalt</span><textarea value={f.sample} onChange={set("sample")} maxLength={2000} rows={4} placeholder="Ein kurzer Text oder eine Analyse von dir (mindestens 20 Zeichen)" /></label>
        <label className="v-field"><span>Gewünschte Zusammenarbeit (optional)</span><input value={f.wish} onChange={set("wish")} maxLength={500} /></label>
        <label className="v-field"><span>Kontakt (E-Mail oder Telegram)</span><input value={f.contact} onChange={set("contact")} maxLength={120} /></label>
        {msg && <div className="v-err" role="alert">{msg}</div>}
        <button type="button" className="btn" disabled={busy} onClick={apply}>Bewerbung senden</button></>}
    </section>}
    <p className="mu">Bezahlte Creator-Kanäle und Einnahmen sind vorbereitet, aber ausgeschaltet.</p>
  </>;
}
