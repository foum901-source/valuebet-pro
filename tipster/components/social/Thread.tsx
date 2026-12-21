"use client";
// Diskussion zu einem Spiel (fixture) oder Beitrag (post): Eingabefeld, Sortierung Beliebt/Neueste/Live, Gefällt mir und Emoji-Reaktionen,
// Antworten, Erwähnungen, eigene Kommentare bearbeiten und löschen, Melden, Blockieren, Teilen. Fehlgeschlagenes wird sichtbar zurückgenommen.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/components/Link";
import { toast } from "@/components/Viewer";
import { Avatar, ago, api, EMOJIS, Menu, Rich, NeedProfile, ShareButton } from "@/components/social/ui";

type Cm = { id: string; parent: string | null; nick: string | null; avatar: string | null; creator: boolean; verified: boolean; body: string | null; deleted: boolean; edited: boolean; at: string; mine: boolean; r: Record<string, number>; meine: string | null };
type Data = { aktiv: boolean; nick?: string | null; sort?: string; comments?: Cm[]; teilnehmer?: number; mod?: boolean };
const SORTS = [["beliebt", "Beliebt"], ["neueste", "Neueste"], ["live", "Live"]] as const;

export default function Thread({ fixture, post, title, live = false, empty = "Wie siehst du dieses Spiel? Schreibe den ersten Kommentar.", share }: { fixture?: string; post?: string; title?: string; live?: boolean; empty?: string; share?: string }) {
  const q = fixture ? `f=${encodeURIComponent(fixture)}` : `p=${post}`;
  const [d, setD] = useState<Data | null>(null), [sort, setSort] = useState<string>(live ? "live" : "neueste"), [text, setText] = useState(""), [msg, setMsg] = useState("");
  const [reply, setReply] = useState<string | null>(null), [rtext, setRtext] = useState(""), [edit, setEdit] = useState<string | null>(null), [etext, setEtext] = useState(""), [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const seq = useRef(0);
  const load = useCallback(async () => { const n = ++seq.current; const r = await api<Data>(`/api/kommentar?${q}&sort=${sort}`); if (n === seq.current) setD(r.ok ? r.j : { aktiv: false }); }, [q, sort]);
  useEffect(() => { load(); }, [load]);
  // Live-Diskussion: alle 30 Sekunden neu, nur wenn sichtbar
  useEffect(() => { if (!live) return; const t = setInterval(() => { if (!document.hidden) load(); }, 30000); return () => clearInterval(t); }, [live, load]);
  if (!d) return <section className="v-comments" aria-busy="true"><div className="v-skel" /><div className="v-skel" /></section>;
  if (!d.aktiv) return <section className="v-comments"><div className="note">Die Diskussion ist gerade nicht erreichbar. <button type="button" className="v-act" onClick={load}>Erneut laden</button></div></section>;
  const send = async (body: string, parent?: string) => {
    if (sending.current || !body.trim()) return;
    sending.current = true; setBusy(true); setMsg("");
    const r = await api("/api/kommentar", "POST", { ...(fixture ? { f: fixture } : { p: post }), body, ...(parent ? { parent } : {}) });
    if (r.ok) { if (parent) { setRtext(""); setReply(null); } else setText(""); await load(); } else setMsg(r.j.text ?? "Das hat nicht geklappt.");
    setBusy(false); sending.current = false;
  };
  // Reaktion sofort anzeigen, bei Fehler zurücknehmen und Grund nennen
  const react = async (c: Cm, k: string) => {
    const next = c.meine === k ? null : k, before = d;
    setD({ ...d, comments: d.comments?.map((x) => x.id !== c.id ? x : { ...x, meine: next, r: { ...x.r, ...(c.meine ? { [c.meine]: Math.max(0, (x.r[c.meine] ?? 1) - 1) } : {}), ...(next ? { [next]: (x.r[next] ?? 0) + (c.meine === next ? 0 : 1) } : {}) } }) });
    const r = await api("/api/kommentar", "POST", { a: "react", id: c.id, emoji: next });
    if (!r.ok) { setD(before); toast(r.j.text ?? "Reaktion nicht gespeichert."); }
  };
  const act = async (body: object, ok: string) => { setBusy(true); const r = await api("/api/kommentar", "POST", body); setBusy(false); if (r.ok) { toast(ok); await load(); } else toast(r.j.text ?? "Das hat nicht geklappt."); };
  const block = async (nick: string) => { if (!confirm(`${nick} blockieren? Ihr seht euch gegenseitig nicht mehr, Folgen und Freundschaft enden.`)) return; const r = await api("/api/social", "POST", { a: "block", nick }); if (r.ok) { toast(`${nick} blockiert`); await load(); } else toast(r.j.text ?? "Das hat nicht geklappt."); };
  const all = d.comments ?? [], tops = all.filter((c) => !c.parent), kids = (id: string) => all.filter((c) => c.parent === id);
  const input = (v: string, set: (s: string) => void, label: string, ph: string, go: () => void, autoFocus = false) => (
    <form className="v-cin" onSubmit={(e) => { e.preventDefault(); go(); }}>
      <input value={v} maxLength={300} onChange={(e) => { set(e.target.value); setMsg(""); }} placeholder={ph} aria-label={label} enterKeyHint="send" autoFocus={autoFocus} />
      <button type="submit" className="btn" disabled={busy || !v.trim()}>Senden</button>
    </form>);
  const one = (c: Cm, child = false) => (
    <article key={c.id} className={`v-cm${child ? " kid" : ""}`} aria-label={c.deleted ? "Gelöschter Kommentar" : `Kommentar von ${c.nick}`}>
      {c.deleted ? <div className="t mu">Dieser Kommentar wurde gelöscht.</div> : <>
        <div className="h">
          <Avatar nick={c.nick} avatar={c.avatar} size={28} />
          <Link href={`/u/${encodeURIComponent(c.nick ?? "")}`} className="n">{c.nick}{c.verified ? <span className="v-ver" title="Verifizierter Creator">✓</span> : c.creator ? <span className="v-crt">Creator</span> : null}</Link>
          {c.mine && <span className="mu">du</span>}<span className="mu">{ago(c.at)}{c.edited ? " · bearbeitet" : ""}</span>
          <Menu label="Weitere Aktionen">
            {c.mine && <button type="button" role="menuitem" onClick={() => { setEdit(c.id); setEtext(c.body ?? ""); }}>Bearbeiten</button>}
            {(c.mine || d.mod) && <button type="button" role="menuitem" onClick={() => { if (confirm("Kommentar löschen?")) act({ a: "delete", id: c.id }, "Gelöscht"); }}>Löschen</button>}
            {!c.mine && <button type="button" role="menuitem" onClick={() => act({ a: "report", id: c.id }, "Gemeldet. Die Moderation schaut es sich an.")}>Melden</button>}
            {!c.mine && c.nick && <button type="button" role="menuitem" onClick={() => block(c.nick!)}>{c.nick} blockieren</button>}
          </Menu>
        </div>
        {edit === c.id ? input(etext, setEtext, "Kommentar bearbeiten", "Kommentar bearbeiten", async () => { await act({ a: "edit", id: c.id, body: etext }, "Gespeichert"); setEdit(null); }, true) : <div className="t"><Rich text={c.body ?? ""} /></div>}
        <div className="a" role="group" aria-label="Reaktionen">
          {EMOJIS.map(([k, e, l]) => (k === "like" || c.r[k] || c.meine === k) ? <button key={k} type="button" className={`v-react${c.meine === k ? " on" : ""}`} aria-pressed={c.meine === k} aria-label={`${l}, ${c.r[k] ?? 0}`} onClick={() => d.nick !== undefined && react(c, k)}>{e}{c.r[k] ? <i>{c.r[k]}</i> : null}</button> : null)}
          <details className="v-more-r"><summary aria-label="Weitere Reaktionen">+</summary><div>{EMOJIS.filter(([k]) => k !== "like").map(([k, e, l]) => <button key={k} type="button" aria-label={l} onClick={(ev) => { (ev.currentTarget.closest("details") as HTMLDetailsElement).open = false; react(c, k); }}>{e}</button>)}</div></details>
          {!child && d.nick && <button type="button" className="v-act" onClick={() => { setReply(reply === c.id ? null : c.id); setRtext(`@${c.nick} `); }} aria-expanded={reply === c.id}>Antworten{kids(c.id).length ? ` · ${kids(c.id).length}` : ""}</button>}
          {child && d.nick && <button type="button" className="v-act" onClick={() => { setReply(c.parent); setRtext(`@${c.nick} `); }}>Antworten</button>}
        </div></>}
      {!child && kids(c.id).map((k) => one(k, true))}
      {!child && reply === c.id && input(rtext, setRtext, `Antwort an ${c.nick ?? "Kommentar"}`, "Deine Antwort", () => send(rtext, c.id), true)}
    </article>);
  return (
    <section className="v-comments" aria-label={title ?? "Diskussion"}>
      <div className="v-thead">
        <div className="v-sort" role="tablist" aria-label="Sortierung">{SORTS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={sort === k} className={sort === k ? "on" : ""} onClick={() => setSort(k)}>{l}</button>)}</div>
        <span className="mu">{d.teilnehmer ? `${d.teilnehmer} ${d.teilnehmer === 1 ? "Person diskutiert" : "Personen diskutieren"}` : ""}</span>
        {share && <ShareButton path={share} title={title ?? "Diskussion"} />}
      </div>
      {!d.nick ? <NeedProfile what="zu kommentieren" /> : input(text, setText, "Kommentar schreiben", fixture ? "Was sagst du zum Spiel?" : "Kommentar schreiben", () => send(text))}
      {msg && <div className="v-err" role="alert">{msg}</div>}
      {tops.length ? tops.map((c) => one(c)) : <p className="v-empty">{empty}</p>}
      <p className="mu v-rules">Sachlich bleiben: Beleidigungen und Links werden abgelehnt. Mit @Name erwähnst du jemanden.</p>
    </section>);
}
