"use client";
// Gruppen: Übersicht (meine, entdecken, gründen), Detail (Beiträge, Mitglieder, Rangliste, Verwaltung), Einladung annehmen.
import { useCallback, useEffect, useState } from "react";
import Link from "@/components/Link";
import { useRouter } from "next/navigation";
import { toast } from "@/components/Viewer";
import { Avatar, api } from "@/components/social/ui";
import { Composer, Feed } from "@/components/social/Post";
import { SPORTS } from "@/lib/sport";
type G = { name: string; slug: string; description: string | null; rules: string | null; sport: string | null; visibility: "public" | "private" | "closed"; avatar: string | null; mitglieder?: number; ich?: { rolle: string; status: string } | null };
const VIS: Record<string, string> = { public: "Öffentlich", private: "Privat · Beitritt auf Anfrage", closed: "Geschlossen · nur mit Einladung" };
const ROLE: Record<string, string> = { owner: "Gründer", admin: "Admin", mod: "Moderator", member: "Mitglied" };
const GCard = ({ g }: { g: G }) => <Link href={`/gruppen/${g.slug}`} className="v-gcard"><Avatar nick={g.name} avatar={g.avatar} size={48} /><span><b>{g.name}</b><small className="mu">{VIS[g.visibility]}{g.sport ? ` · ${SPORTS.find((s) => s.key === g.sport)?.label ?? g.sport}` : ""} · {g.mitglieder ?? 0} {g.mitglieder === 1 ? "Mitglied" : "Mitglieder"}{g.ich?.status === "requested" ? " · Anfrage offen" : g.ich?.status === "invited" ? " · eingeladen" : g.ich ? ` · ${ROLE[g.ich.rolle]}` : ""}</small>{g.description && <small className="d">{g.description}</small>}</span></Link>;

export function GroupsHome() {
  const [d, setD] = useState<{ ok: boolean; meine: G[]; entdecken: G[] } | null>(null), [form, setForm] = useState(false), [name, setName] = useState(""), [desc, setDesc] = useState(""), [vis, setVis] = useState("public"), [sport, setSport] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const router = useRouter();
  const load = useCallback(async () => { const r = await api<{ meine: G[]; entdecken: G[] }>("/api/gruppen"); setD({ ok: r.ok, meine: r.j.meine ?? [], entdecken: r.j.entdecken ?? [] }); }, []);
  useEffect(() => { load(); }, [load]);
  const create = async () => { setBusy(true); setMsg(""); const r = await api<{ slug?: string }>("/api/gruppen", "POST", { a: "create", name, description: desc, visibility: vis, sport: sport || null }); setBusy(false); if (r.ok && r.j.slug) { toast("Gruppe gegründet"); router.push(`/gruppen/${r.j.slug}`); } else setMsg(r.j.text ?? "Nicht angelegt."); };
  return <>
    {!form ? <button type="button" className="btn" onClick={() => setForm(true)}>Gruppe gründen</button> : <section className="v-box" aria-label="Gruppe gründen">
      <h2 className="v-h2">Neue Gruppe</h2>
      <label className="v-field"><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={50} placeholder="z. B. Derby-Freunde Bremen" /></label>
      <label className="v-field"><span>Beschreibung</span><textarea value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={500} rows={2} /></label>
      <div className="v-field"><span>Wer kann beitreten?</span><div className="v-kinds">{Object.entries(VIS).map(([k, l]) => <button key={k} type="button" className={`pill${vis === k ? " on" : ""}`} aria-pressed={vis === k} onClick={() => setVis(k)}>{l}</button>)}</div></div>
      <div className="v-field"><span>Sportart (optional)</span><div className="v-kinds"><button type="button" className={`pill${!sport ? " on" : ""}`} onClick={() => setSport("")}>Alle</button>{SPORTS.map((s) => <button key={s.key} type="button" className={`pill${sport === s.key ? " on" : ""}`} aria-pressed={sport === s.key} onClick={() => setSport(s.key)}>{s.label}</button>)}</div></div>
      {msg && <div className="v-err" role="alert">{msg}</div>}
      <div className="row"><button type="button" className="btn ghost" onClick={() => setForm(false)}>Abbrechen</button><button type="button" className="btn" disabled={busy || name.trim().length < 3} onClick={create}>Gründen</button></div>
    </section>}
    {!d ? <div className="v-skel big" /> : !d.ok ? <div className="note">Gruppen sind gerade nicht erreichbar. <button type="button" className="v-act" onClick={load}>Erneut laden</button></div> : <>
      <h2 className="v-h2">Meine Gruppen</h2>{d.meine.length ? <div className="v-glist">{d.meine.map((g) => <GCard key={g.slug} g={g} />)}</div> : <p className="v-empty">Noch in keiner Gruppe. Gründe eine für deine Freunde oder tritt einer öffentlichen bei.</p>}
      <h2 className="v-h2">Entdecken</h2>{d.entdecken.length ? <div className="v-glist">{d.entdecken.map((g) => <GCard key={g.slug} g={g} />)}</div> : <p className="v-empty">Noch keine öffentlichen Gruppen. Deine könnte die erste sein.</p>}
    </>}
  </>;
}

type Det = { gruppe: G & { rules: string | null }; mitglieder: number; ich: { rolle: string; status: string } | null; sichtbar: boolean; liste?: { nick: string; avatar: string | null; rolle: string }[]; anfragen?: { nick: string; avatar: string | null }[]; rangliste?: { nick: string; punkte: number; richtig: number; tipps: number }[]; einladungen?: { code: string; expires_at: string; uses: number; max_uses: number }[] };
export function GroupView({ slug }: { slug: string }) {
  const [d, setD] = useState<{ ok: boolean; status: number; g?: Det } | null>(null), [tab, setTab] = useState("beitraege"), [k, setK] = useState(0), [nick, setNick] = useState<string | null | undefined>(undefined), [inv, setInv] = useState("");
  const router = useRouter();
  const load = useCallback(async () => { const r = await api<Det>(`/api/gruppen?slug=${slug}`); setD({ ok: r.ok, status: r.status, g: r.ok ? r.j : undefined }); }, [slug]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div className="v-skel big" />;
  if (!d.ok || !d.g) return <div className="note">{d.status === 404 ? "Diese Gruppe gibt es nicht." : "Die Gruppe ist gerade nicht erreichbar."} <Link href="/gruppen" style={{ fontWeight: 600 }}>Alle Gruppen</Link></div>;
  const g = d.g, mgr = !!g.ich && g.ich.status === "active" && (g.ich.rolle === "owner" || g.ich.rolle === "admin");
  const act = async (body: object, ok: string) => { const r = await api<{ code?: string; status?: string }>("/api/gruppen", "POST", { slug, ...body }); if (r.ok) { toast(ok); load(); if (r.j.code) setInv(`${location.origin}/gruppen/einladung/${r.j.code}`); } else toast(r.j.text ?? "Das hat nicht geklappt."); return r; };
  return <>
    <section className="v-ghead">
      <Avatar nick={g.gruppe.name} avatar={g.gruppe.avatar} size={72} />
      <div><h1>{g.gruppe.name}</h1><div className="mu">{VIS[g.gruppe.visibility]} · {g.mitglieder} {g.mitglieder === 1 ? "Mitglied" : "Mitglieder"}{g.ich?.status === "active" ? ` · du: ${ROLE[g.ich.rolle]}` : ""}</div>{g.gruppe.description && <p>{g.gruppe.description}</p>}
        <div className="v-prof-a">
          {!g.ich && g.gruppe.visibility !== "closed" && <button type="button" className="btn" onClick={() => act({ a: "join" }, g.gruppe.visibility === "public" ? "Beigetreten" : "Anfrage gesendet")}>{g.gruppe.visibility === "public" ? "Beitreten" : "Beitritt anfragen"}</button>}
          {g.ich?.status === "invited" && <button type="button" className="btn" onClick={() => act({ a: "join" }, "Beigetreten")}>Einladung annehmen</button>}
          {g.ich?.status === "requested" && <span className="note">Deine Anfrage wartet auf Bestätigung.</span>}
          {!g.ich && g.gruppe.visibility === "closed" && <span className="note">Geschlossene Gruppe: Beitritt nur mit Einladung.</span>}
          {(mgr || (g.gruppe.visibility === "public" && g.ich?.status === "active")) && <button type="button" className="btn ghost" onClick={() => act({ a: "invite_link" }, "Einladungslink erstellt")}>Einladungslink</button>}
          {g.ich?.status === "active" && g.ich.rolle !== "owner" && <button type="button" className="btn ghost" onClick={async () => { if (confirm("Gruppe verlassen?")) { const r = await act({ a: "leave" }, "Gruppe verlassen"); if (r.ok) router.push("/gruppen"); } }}>Verlassen</button>}
        </div>
        {inv && <div className="v-inv"><input readOnly value={inv} aria-label="Einladungslink" onFocus={(e) => e.target.select()} /><button type="button" className="btn" onClick={async () => { try { if (navigator.share) await navigator.share({ title: g.gruppe.name, url: inv }); else { await navigator.clipboard.writeText(inv); toast("Link kopiert"); } } catch { /* abgebrochen */ } }}>Teilen</button></div>}
      </div>
    </section>
    {!g.sichtbar ? <div className="note">Inhalte dieser Gruppe sehen nur Mitglieder.</div> : <>
      <div className="v-stabs" role="tablist">{[["beitraege", "Beiträge"], ["mitglieder", `Mitglieder${g.anfragen?.length ? ` · ${g.anfragen.length} Anfragen` : ""}`], ["rangliste", "Rangliste"], ["regeln", "Regeln"]].map(([k2, l]) => <button key={k2} type="button" role="tab" aria-selected={tab === k2} className={tab === k2 ? "on" : ""} onClick={() => setTab(k2)}>{l}</button>)}</div>
      {tab === "beitraege" && <>{g.ich?.status === "active" && <Composer nick={nick} group={slug} prompt="Was gibt es Neues in der Gruppe?" onPosted={() => setK(k + 1)} />}<Feed key={k} group={slug} onNick={setNick} canPin={mgr} /></>}
      {tab === "mitglieder" && <section className="v-box">
        {mgr && (g.anfragen?.length ?? 0) > 0 && <><h2 className="v-h2">Beitrittsanfragen</h2>{g.anfragen!.map((m) => <div key={m.nick} className="v-mem"><Avatar nick={m.nick} avatar={m.avatar} size={32} /><Link href={`/u/${encodeURIComponent(m.nick)}`}>{m.nick}</Link><button type="button" className="btn" onClick={() => act({ a: "approve", nick: m.nick }, "Bestätigt")}>Bestätigen</button><button type="button" className="btn ghost" onClick={() => act({ a: "decline", nick: m.nick }, "Abgelehnt")}>Ablehnen</button></div>)}</>}
        {mgr && <form className="v-cin" onSubmit={(e) => { e.preventDefault(); const n = (e.currentTarget.elements.namedItem("n") as HTMLInputElement).value.trim(); if (n) act({ a: "invite_user", nick: n }, "Eingeladen"); }}><input name="n" placeholder="Name einladen" aria-label="Name einladen" maxLength={20} /><button type="submit" className="btn">Einladen</button></form>}
        <h2 className="v-h2">Mitglieder</h2>{g.liste?.map((m) => <div key={m.nick} className="v-mem"><Avatar nick={m.nick} avatar={m.avatar} size={32} /><Link href={`/u/${encodeURIComponent(m.nick)}`}>{m.nick}</Link><span className="mu">{ROLE[m.rolle]}</span>
          {mgr && m.rolle !== "owner" && <select aria-label={`Rolle von ${m.nick}`} value={m.rolle} onChange={(e) => act({ a: "role", nick: m.nick, role: e.target.value }, "Rolle geändert")}>{(g.ich?.rolle === "owner" ? ["admin", "mod", "member"] : ["mod", "member"]).map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}</select>}
          {mgr && m.rolle !== "owner" && <button type="button" className="v-act" onClick={() => { if (confirm(`${m.nick} entfernen?`)) act({ a: "remove", nick: m.nick }, "Entfernt"); }}>Entfernen</button>}</div>)}
      </section>}
      {tab === "rangliste" && <section className="v-box"><h2 className="v-h2">Rangliste der Gruppe</h2><p className="mu">Punkte aus ausgewerteten Tipps der Mitglieder im Tippspiel.</p>{g.rangliste?.length ? <ol className="v-rank">{g.rangliste.map((x) => <li key={x.nick}><Link href={`/u/${encodeURIComponent(x.nick)}`}>{x.nick}</Link><b>{x.punkte}</b><span className="mu">{x.richtig} von {x.tipps} richtig</span></li>)}</ol> : <p className="v-empty">Noch keine ausgewerteten Tipps in dieser Gruppe. Tippt im Match Center mit.</p>}</section>}
      {tab === "regeln" && <section className="v-box"><h2 className="v-h2">Gruppenregeln</h2>{g.gruppe.rules ? <p style={{ whiteSpace: "pre-wrap" }}>{g.gruppe.rules}</p> : <p className="mu">Keine eigenen Regeln. Es gelten die Regeln der App.</p>}
        {mgr && <form onSubmit={(e) => { e.preventDefault(); act({ a: "update", rules: (e.currentTarget.elements.namedItem("r") as HTMLTextAreaElement).value }, "Regeln gespeichert"); }}><label className="v-field"><span>Regeln bearbeiten</span><textarea name="r" defaultValue={g.gruppe.rules ?? ""} maxLength={1000} rows={4} /></label><button type="submit" className="btn">Speichern</button></form>}</section>}
    </>}
  </>;
}
export function InviteView({ code }: { code: string }) {
  const [d, setD] = useState<{ ok: boolean; status: number; j: { gruppe?: G; ich?: boolean; text?: string } } | null>(null), [busy, setBusy] = useState(false);
  const router = useRouter();
  useEffect(() => { api<{ gruppe?: G; ich?: boolean }>(`/api/gruppen?einladung=${code}`).then((r) => setD({ ok: r.ok, status: r.status, j: r.j })); }, [code]);
  if (!d) return <div className="v-skel big" />;
  if (!d.ok || !d.j.gruppe) return <div className="note">{d.j.text ?? "Diese Einladung gibt es nicht."}</div>;
  const g = d.j.gruppe;
  return <section className="v-box v-invite"><Avatar nick={g.name} avatar={g.avatar} size={72} /><h1>{g.name}</h1><p className="mu">{VIS[g.visibility]}</p>{g.description && <p>{g.description}</p>}
    {d.j.ich ? <Link href={`/gruppen/${g.slug}`} className="btn">Zur Gruppe</Link> : <button type="button" className="btn" disabled={busy} onClick={async () => { setBusy(true); const r = await api<{ slug?: string }>("/api/gruppen", "POST", { a: "accept_invite", code }); setBusy(false); if (r.ok) { toast("Willkommen in der Gruppe"); router.push(`/gruppen/${r.j.slug ?? g.slug}`); } else toast(r.j.text ?? "Das hat nicht geklappt."); }}>Einladung annehmen</button>}</section>;
}
