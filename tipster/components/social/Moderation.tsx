"use client";
// Moderation (auch auf dem Smartphone): Meldungen prüfen, Creator-Bewerbungen, Nutzer sperren und Rollen, Protokoll.
import { useCallback, useEffect, useState } from "react";
import Link from "@/components/Link";
import { toast } from "@/components/Viewer";
import { api, ago } from "@/components/social/ui";
type Rep = { key: string; typ: string; id: string; anzahl: number; gruende: string[]; seit: string; text: string | null; ausgeblendet: boolean; autor: string | null };
type App = { id: string; name: string; sport: string; channel: string | null; sample: string; wish: string | null; contact: string; status: string; created_at: string; profil: string | null };
export default function Moderation() {
  const [tab, setTab] = useState("meldungen"), [reps, setReps] = useState<{ ok: boolean; items: Rep[]; admin: boolean } | null>(null), [apps, setApps] = useState<App[] | null>(null), [log, setLog] = useState<{ id: number; von: string | null; action: string; target_type: string; reason: string | null; created_at: string }[] | null>(null), [nick, setNick] = useState("");
  const load = useCallback(async () => {
    const [a, b, c] = await Promise.all([api<{ meldungen?: Rep[]; admin?: boolean }>("/api/moderation"), api<{ bewerbungen?: App[] }>("/api/creator?pruefen=1"), api<{ protokoll?: typeof log }>("/api/moderation?protokoll=1")]);
    setReps({ ok: a.ok, items: a.j.meldungen ?? [], admin: !!a.j.admin }); setApps(b.ok ? b.j.bewerbungen ?? [] : null); setLog(c.ok ? c.j.protokoll ?? [] : null);
  }, []);
  useEffect(() => { load(); }, [load]);
  if (!reps) return <div className="v-skel big" />;
  if (!reps.ok) return <div className="note">Nur für Moderation und Admins, oder gerade nicht erreichbar.</div>;
  const decide = async (r: Rep, entscheidung: string, verwarnen = false) => { const x = await api("/api/moderation", "POST", { a: "decide", typ: r.typ, id: r.id, entscheidung, verwarnen }); if (x.ok) { toast("Entschieden"); load(); } else toast(x.j.text ?? "Das hat nicht geklappt."); };
  const user = async (a: string, extra: object = {}) => { if (!nick.trim()) return; const x = await api("/api/moderation", "POST", { a, nick: nick.trim(), ...extra }); if (x.ok) { toast("Erledigt"); load(); } else toast(x.j.text ?? "Das hat nicht geklappt."); };
  const app = async (id: string, status: string, verify = false) => { const x = await api("/api/creator", "POST", { a: "decide", id, status, verify }); if (x.ok) { toast("Entschieden"); load(); } else toast(x.j.text ?? "Das hat nicht geklappt."); };
  const pending = apps?.filter((a) => a.status === "pending") ?? [];
  return <>
    <div className="v-stabs" role="tablist">{[["meldungen", `Meldungen${reps.items.length ? ` · ${reps.items.length}` : ""}`], ["creator", `Creator${pending.length ? ` · ${pending.length}` : ""}`], ["nutzer", "Nutzer"], ["protokoll", "Protokoll"]].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === "meldungen" && (reps.items.length ? reps.items.map((r) => <section key={r.key} className="v-box v-rep"><div className="row"><b>{r.typ === "comment" ? "Kommentar" : r.typ === "post" ? "Beitrag" : r.typ === "group" ? "Gruppe" : "Profil"} von {r.autor ?? "unbekannt"}</b><span className="mu">{r.anzahl}× gemeldet · {ago(r.seit)}{r.ausgeblendet ? " · ausgeblendet" : ""}</span></div>
      <blockquote>{r.text ?? "Inhalt nicht mehr vorhanden"}</blockquote>{r.gruende.length > 0 && <p className="mu">Gründe: {r.gruende.join(" · ")}</p>}
      <div className="v-prof-a">{r.typ === "post" && <Link href={`/community/b/${r.id}`} className="btn ghost">Ansehen</Link>}<button type="button" className="btn" onClick={() => decide(r, "ausblenden")}>Ausblenden</button><button type="button" className="btn" onClick={() => decide(r, "ausblenden", true)}>Ausblenden und verwarnen</button>{r.ausgeblendet && <button type="button" className="btn ghost" onClick={() => decide(r, "einblenden")}>Wieder einblenden</button>}<button type="button" className="btn ghost" onClick={() => decide(r, "zurueckweisen")}>Meldung zurückweisen</button></div></section>)
      : <p className="v-empty">Keine offenen Meldungen.</p>)}
    {tab === "creator" && (apps === null ? <div className="note">Creator-Bewerbungen sind gerade nicht erreichbar.</div> : apps.length ? apps.map((a) => <section key={a.id} className="v-box"><div className="row"><b>{a.name}</b><span className="mu">{a.status === "pending" ? "offen" : a.status === "approved" ? "angenommen" : "abgelehnt"} · {ago(a.created_at)}</span></div>
      <p className="mu">Profil: {a.profil ?? "?"} · {a.sport}{a.channel ? ` · ${a.channel}` : ""} · Kontakt: {a.contact}</p><blockquote>{a.sample}</blockquote>{a.wish && <p className="mu">Wunsch: {a.wish}</p>}
      {a.status === "pending" && <div className="v-prof-a"><button type="button" className="btn" onClick={() => app(a.id, "approved")}>Annehmen</button>{reps.admin && <button type="button" className="btn" onClick={() => app(a.id, "approved", true)}>Annehmen und verifizieren</button>}<button type="button" className="btn ghost" onClick={() => app(a.id, "rejected")}>Ablehnen</button></div>}</section>)
      : <p className="v-empty">Noch keine Bewerbungen.</p>)}
    {tab === "nutzer" && <section className="v-box"><label className="v-field"><span>Profilname</span><input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} /></label>
      <div className="v-prof-a"><button type="button" className="btn" onClick={() => user("sperre_befristet", { stunden: 24 })}>24 Stunden sperren</button><button type="button" className="btn" onClick={() => user("sperre_befristet", { stunden: 168 })}>7 Tage sperren</button><button type="button" className="btn ghost" onClick={() => user("sperre_aufheben")}>Sperre aufheben</button>
        {reps.admin && <><button type="button" className="btn" onClick={() => { if (confirm("Dauerhaft sperren? Das Gerät verliert den Zugang.")) user("sperre_dauerhaft"); }}>Dauerhaft sperren</button><button type="button" className="btn ghost" onClick={() => user("rolle", { rolle: "mod" })}>Zum Moderator machen</button><button type="button" className="btn ghost" onClick={() => user("rolle", { rolle: "user" })}>Rolle zurücksetzen</button></>}</div>
      <p className="mu">Befristete Sperren sind Stummschaltungen (schreiben und reagieren gesperrt). Dauerhafte Sperren und Rollen vergeben nur Admins. Neue Geräte brauchen ohnehin eine Freigabe, das schützt vor Mehrfachkonten.</p></section>}
    {tab === "protokoll" && (log === null ? <div className="note">Protokoll gerade nicht erreichbar.</div> : log.length ? <ul className="v-ledger">{log.map((l) => <li key={l.id}><span>{l.action.replaceAll("_", " ")} · {l.target_type}</span><small className="mu">{l.von ?? "System"} · {ago(l.created_at)}{l.reason ? ` · ${l.reason}` : ""}</small></li>)}</ul> : <p className="v-empty">Noch keine Entscheidungen.</p>)}
  </>;
}
