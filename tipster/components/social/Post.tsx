"use client";
// Beitragskarte, Eingabe für neue Beiträge und Feed mit Reitern. Alle Zahlen kommen vom Server (echte Reaktionen, Kommentare, Stimmen).
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/components/Link";
import { toast } from "@/components/Viewer";
import { Avatar, ago, api, EMOJIS, KIND_LABEL, Menu, Rich, NeedProfile, ShareButton } from "@/components/social/ui";

export type FeedPost = {
  id: string; kind: string; body: string; at: string; edited: boolean; pinned: boolean; app: boolean; mine: boolean;
  author: { nick: string; avatar: string | null; creator: boolean; verified: boolean; app: boolean };
  group: { name: string; slug: string; visibility: string } | null; ref: { fixture: string | null; team: string | null; league: string | null };
  reactions: Record<string, number>; myReaction: string | null; comments: number; saved: boolean; participants: number;
  poll: { id: string; options: string[]; counts: number[]; total: number; mine: number | null; closesAt: string | null; closed: boolean; duel: { fixture: string | null; claim: string; result: string | null } | null } | null;
};
const CLAIM: Record<string, string> = { H: "Heimsieg", D: "Unentschieden", A: "Auswärtssieg" };

function PollBox({ p, onVoted }: { p: NonNullable<FeedPost["poll"]>; onVoted: () => void }) {
  const [busy, setBusy] = useState(false);
  const show = p.mine !== null || p.closed;
  const vote = async (i: number) => { setBusy(true); const r = await api("/api/umfrage", "POST", { poll: p.id, option: i }); setBusy(false); if (r.ok) onVoted(); else toast(r.j.text ?? "Stimme nicht gespeichert."); };
  const settled = p.duel?.result;
  return <div className="v-poll">
    {p.duel && <div className="v-duel">Fan-Duell: <b>{CLAIM[p.duel.claim]}</b>{settled ? (settled === "void" ? " · nicht wertbar (abgesagt, verlegt, Elfmeterschießen oder kein eindeutiger Endstand)" : ` · Ergebnis: ${CLAIM[settled]}, die These ${settled === p.duel.claim ? "lag richtig" : "lag falsch"}`) : p.closed ? " · geschlossen, Auswertung nach Spielende" : " · Einschätzung ist endgültig"}<small className="mu" style={{ display: "block" }}>Gewertet wird der Endstand laut Quelle, mit Verlängerung. Nach Elfmeterschießen oder ohne Endstand binnen 7 Tagen zählt das Duell nicht.</small></div>}
    {p.options.map((o, i) => { const pct = p.total ? Math.round((p.counts[i] / p.total) * 100) : 0; return (
      <button key={i} type="button" className={`v-opt${p.mine === i ? " on" : ""}`} disabled={busy || p.closed || (!!p.duel && p.mine !== null)} aria-pressed={p.mine === i} onClick={() => vote(i)}>
        {show && <i style={{ width: `${pct}%` }} aria-hidden="true" />}<span>{o}</span>{show && <b>{pct} %</b>}
      </button>); })}
    <div className="mu">{p.total} {p.total === 1 ? "Stimme" : "Stimmen"}{p.closesAt ? ` · ${p.closed ? "geschlossen" : `schließt ${new Date(p.closesAt).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`}` : ""}{!show ? " · Ergebnis nach deiner Stimme" : ""}</div>
  </div>;
}

export function PostCard({ p, onChange, full = false, canPin = false }: { p: FeedPost; onChange: () => void; full?: boolean; canPin?: boolean }) {
  const [post, setPost] = useState(p), [editing, setEditing] = useState(false), [txt, setTxt] = useState(p.body);
  useEffect(() => { setPost(p); setTxt(p.body); }, [p]);
  // Reaktionen nacheinander schicken: Bei schnellem Antippen kommt der Server in derselben Reihenfolge an wie die Anzeige.
  const chain = useRef<Promise<unknown>>(Promise.resolve()), confirmed = useRef(p);
  useEffect(() => { confirmed.current = p; }, [p]);
  const react = (k: string) => {
    const next = post.myReaction === k ? null : k;
    const r2 = { ...post.reactions }; if (post.myReaction) r2[post.myReaction] = Math.max(0, (r2[post.myReaction] ?? 1) - 1); if (next) r2[next] = (r2[next] ?? 0) + 1;
    const shown = { ...post, myReaction: next, reactions: r2 };
    setPost(shown);
    chain.current = chain.current.then(async () => {
      const r = await api("/api/beitraege", "POST", { a: "react", id: post.id, emoji: next });
      if (r.ok) confirmed.current = shown; else { setPost(confirmed.current); toast(r.j.text ?? "Reaktion nicht gespeichert. Prüfe die Verbindung."); }
    });
  };
  const save = async () => { const before = post; setPost({ ...post, saved: !post.saved }); const r = await api("/api/beitraege", "POST", { a: "save", id: post.id, on: !post.saved }); if (!r.ok) { setPost(before); toast(r.j.text ?? "Nicht gespeichert."); } else toast(post.saved ? "Nicht mehr gespeichert" : "Gespeichert"); };
  const act = async (body: object, ok: string) => { const r = await api("/api/beitraege", "POST", body); if (r.ok) { toast(ok); onChange(); } else toast(r.j.text ?? "Das hat nicht geklappt."); };
  const del = async () => { if (!confirm("Beitrag löschen?")) return; const r = await api(`/api/beitraege?id=${post.id}`, "DELETE"); if (r.ok) { toast("Gelöscht"); onChange(); } else toast(r.j.text ?? "Das hat nicht geklappt."); };
  const saveEdit = async () => { const r = await api("/api/beitraege", "PATCH", { id: post.id, body: txt }); if (r.ok) { setEditing(false); toast("Gespeichert"); onChange(); } else toast(r.j.text ?? "Das hat nicht geklappt."); };
  const block = async () => { if (!confirm(`${post.author.nick} blockieren?`)) return; const r = await api("/api/social", "POST", { a: "block", nick: post.author.nick }); if (r.ok) { toast("Blockiert"); onChange(); } else toast(r.j.text ?? "Das hat nicht geklappt."); };
  const total = Object.values(post.reactions).reduce((a, b) => a + b, 0);
  return <article className={`v-post${post.app ? " app" : ""}${post.pinned ? " pinned" : ""}`} aria-label={`${KIND_LABEL[post.kind] ?? "Beitrag"} von ${post.author.nick}`}>
    <header className="v-post-h">
      {post.app ? <span className="v-av app" aria-hidden="true">V</span> : <Link href={`/u/${encodeURIComponent(post.author.nick)}`} aria-hidden="true" tabIndex={-1}><Avatar nick={post.author.nick} avatar={post.author.avatar} size={44} /></Link>}
      <div className="who">
        {post.app ? <b>ValueBet <span className="v-appmark">App</span></b> : <Link href={`/u/${encodeURIComponent(post.author.nick)}`} className="n">{post.author.nick}{post.author.verified ? <span className="v-ver" title="Verifizierter Creator">✓</span> : post.author.creator ? <span className="v-crt">Creator</span> : null}</Link>}
        <span className="mu">{ago(post.at)}{post.edited ? " · bearbeitet" : ""}{post.group ? <> · <Link href={`/gruppen/${post.group.slug}`}>{post.group.name}</Link></> : null}</span>
      </div>
      <span className={`v-kind k-${post.kind}`}>{post.pinned ? "Angepinnt · " : ""}{KIND_LABEL[post.kind] ?? "Beitrag"}</span>
      {!post.app && <Menu label="Weitere Aktionen">
        {post.mine && !post.poll && <button type="button" role="menuitem" onClick={() => setEditing(true)}>Bearbeiten</button>}
        {post.mine && <button type="button" role="menuitem" onClick={del}>Löschen</button>}
        {!post.mine && <button type="button" role="menuitem" onClick={() => act({ a: "report", id: post.id }, "Gemeldet. Die Moderation schaut es sich an.")}>Melden</button>}
        {!post.mine && <button type="button" role="menuitem" onClick={block}>{post.author.nick} blockieren</button>}
        {post.group && canPin && <button type="button" role="menuitem" onClick={() => act({ a: "pin", id: post.id, on: !post.pinned }, post.pinned ? "Nicht mehr angepinnt" : "Angepinnt")}>{post.pinned ? "Nicht mehr anpinnen" : "Anpinnen"}</button>}
      </Menu>}
    </header>
    {editing ? <div className="v-compose-in"><textarea value={txt} onChange={(e) => setTxt(e.target.value)} maxLength={2000} rows={4} aria-label="Beitrag bearbeiten" /><div className="row"><button type="button" className="btn ghost" onClick={() => { setEditing(false); setTxt(post.body); }}>Abbrechen</button><button type="button" className="btn" onClick={saveEdit} disabled={!txt.trim()}>Speichern</button></div></div>
      : <div className={`v-post-b${full ? "" : " clamp"}`}><Rich text={post.body} /></div>}
    {(post.ref.fixture || post.ref.team) && <div className="v-post-ref">{post.ref.fixture && <Link href={`/spiel/${encodeURIComponent(post.ref.fixture)}#kommentare`}>Zum Spiel und seiner Diskussion</Link>}{post.ref.team && <span className="mu">Team: {post.ref.team}</span>}</div>}
    {post.poll && <PollBox p={post.poll} onVoted={onChange} />}
    <footer className="v-post-f">
      <div className="v-reacts" role="group" aria-label="Reaktionen">
        {EMOJIS.map(([k, e, l]) => (k === "like" || post.reactions[k] || post.myReaction === k) ? <button key={k} type="button" className={`v-react${post.myReaction === k ? " on" : ""}`} aria-pressed={post.myReaction === k} aria-label={`${l}, ${post.reactions[k] ?? 0}`} onClick={() => react(k)}>{e}{post.reactions[k] ? <i>{post.reactions[k]}</i> : null}</button> : null)}
        <details className="v-more-r"><summary aria-label="Weitere Reaktionen">+</summary><div>{EMOJIS.filter(([k]) => k !== "like").map(([k, e, l]) => <button key={k} type="button" aria-label={l} onClick={(ev) => { (ev.currentTarget.closest("details") as HTMLDetailsElement).open = false; react(k); }}>{e}</button>)}</div></details>
      </div>
      <Link href={`/community/b/${post.id}`} className="v-act">{post.comments ? `${post.comments} ${post.comments === 1 ? "Kommentar" : "Kommentare"}` : "Kommentieren"}</Link>
      <button type="button" className={`v-act${post.saved ? " on" : ""}`} aria-pressed={post.saved} onClick={save}>{post.saved ? "Gespeichert" : "Speichern"}</button>
      <ShareButton path={`/community/b/${post.id}`} title={`${post.author.nick} auf ValueBet`} />
      {total > 0 && <span className="mu v-tot">{total} {total === 1 ? "Reaktion" : "Reaktionen"}</span>}
    </footer>
  </article>;
}

const KINDS = [["text", "Beitrag"], ["prognose", "Prognose"], ["analyse", "Analyse"], ["umfrage", "Umfrage"], ["hot_take", "Hot Take (steile These)"], ["bewertung", "Spielbewertung"], ["spielerbewertung", "Spielerbewertung"], ["vergleich", "Vergleich"], ["reaktion", "Reaktion"]] as const;
/** Neuer Beitrag. Mit spiel wird er an ein Event gebunden; mit duel als messbare These (Fan-Duell) mit Ausgang. */
export function Composer({ nick, group, fixture, prompt = "Was denkst du über den heutigen Sporttag?", onPosted, duel, dayHint }: { nick: string | null | undefined; group?: string; fixture?: string; prompt?: string; onPosted: () => void; duel?: { home: string; away: string; noDraw?: boolean }; dayHint?: string }) {
  const [open, setOpen] = useState(false), [kind, setKind] = useState("text"), [body, setBody] = useState(""), [opts, setOpts] = useState(["", ""]), [claim, setClaim] = useState<string>(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const sending = useRef(false);
  if (nick === null) return <NeedProfile what="Beiträge zu schreiben" />;
  if (nick === undefined) return null;
  const submit = async () => {
    if (sending.current || !body.trim()) return;
    sending.current = true; setBusy(true); setMsg("");
    const r = await api<{ id?: string }>("/api/beitraege", "POST", { kind, body, gruppe: group, spiel: fixture, ...(kind === "umfrage" ? { optionen: opts.filter((o) => o.trim()) } : {}), ...(kind === "hot_take" && claim ? { these: claim, d: dayHint } : {}) });
    setBusy(false); sending.current = false;
    if (r.ok) { setBody(""); setOpts(["", ""]); setClaim(""); setKind("text"); setOpen(false); toast("Veröffentlicht"); onPosted(); } else setMsg(r.j.text ?? "Nicht veröffentlicht.");
  };
  return <div className={`v-compose${open ? " open" : ""}`}>
    <div className="v-compose-top"><Avatar nick={nick} size={40} /><textarea value={body} onFocus={() => setOpen(true)} onChange={(e) => { setBody(e.target.value); setMsg(""); }} placeholder={prompt} aria-label={prompt} rows={open ? 3 : 1} maxLength={2000} /></div>
    {open && <>
      <div className="v-kinds" role="radiogroup" aria-label="Art des Beitrags">{KINDS.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={kind === k} className={`pill${kind === k ? " on" : ""}`} onClick={() => setKind(k)}>{l}</button>)}</div>
      {kind === "umfrage" && <div className="v-opts">{opts.map((o, i) => <input key={i} value={o} maxLength={60} placeholder={`Antwort ${i + 1}`} aria-label={`Antwort ${i + 1}`} onChange={(e) => setOpts(opts.map((x, j) => (j === i ? e.target.value : x)))} />)}{opts.length < 4 && <button type="button" className="v-act" onClick={() => setOpts([...opts, ""])}>Antwort hinzufügen</button>}</div>}
      {kind === "hot_take" && (duel ? <div className="v-opts"><span className="mu">Messbare These zum Spiel (wird nach Spielende automatisch ausgewertet) oder reine Meinung:</span><div className="v-kinds">{[["", "Nur Meinung"], ["H", `${duel.home} gewinnt`], ...(duel.noDraw ? [] : [["D", "Unentschieden"]]), ["A", `${duel.away} gewinnt`]].map(([k, l]) => <button key={k} type="button" className={`pill${claim === k ? " on" : ""}`} aria-pressed={claim === k} onClick={() => setClaim(k)}>{l}</button>)}</div></div>
        : <p className="mu">Andere können zustimmen oder widersprechen. Eine reine Meinung wird nie als richtig oder falsch bewertet. Messbare Thesen startest du im Match Center eines Spiels.</p>)}
      {msg && <div className="v-err" role="alert">{msg}</div>}
      <div className="row"><span className="mu">{body.length}/2000{group ? " · in dieser Gruppe" : fixture ? " · zu diesem Spiel" : ""}</span><span><button type="button" className="btn ghost" onClick={() => { setOpen(false); setMsg(""); }}>Abbrechen</button> <button type="button" className="btn" onClick={submit} disabled={busy || !body.trim()}>{busy ? "Wird veröffentlicht …" : "Veröffentlichen"}</button></span></div>
    </>}
  </div>;
}

const TABLABEL: Record<string, string> = { fuerdich: "Für dich", folge: "Folge ich", gruppen: "Gruppen", trending: "Trending", freunde: "Freunde" };
const EMPTY: Record<string, string> = { fuerdich: "Noch keine Beiträge. Schreib den ersten oder diskutiere unter einem Spiel von heute.", folge: "Du folgst noch niemandem. Tippe in einem Beitrag auf einen Namen und dann auf Folgen.", gruppen: "Du bist noch in keiner Gruppe. Gründe eine oder tritt einer bei.", trending: "In den letzten zwei Tagen gab es noch keine Diskussionen mit Beteiligung.", freunde: "Noch keine Freunde. Freundschaftsanfragen schickst du im Profil einer Person." };
/** Feed mit Reitern. Lädt beim Wechsel neu; Fehler werden angezeigt, nie als leere Liste getarnt. */
export function Feed({ initialTab = "fuerdich", group, profile, fixture, onNick, emptyText, canPin = false }: { initialTab?: string; group?: string; profile?: string; fixture?: string; onNick?: (n: string | null) => void; emptyText?: string; canPin?: boolean }) {
  const [tab, setTab] = useState(initialTab), [d, setD] = useState<{ ok: boolean; posts: FeedPost[]; privat?: boolean } | null>(null);
  const q = group ? `gruppe=${encodeURIComponent(group)}` : profile ? `profil=${encodeURIComponent(profile)}` : fixture ? `spiel=${encodeURIComponent(fixture)}` : `tab=${tab}`;
  // Nur die zuletzt angeforderte Antwort zählt: Ein langsamer alter Reiter überschreibt nie den neuen.
  const seq = useRef(0);
  const load = useCallback(async () => { const n = ++seq.current; const r = await api<{ posts: FeedPost[]; nick?: string | null; privat?: boolean }>(`/api/beitraege?${q}`); if (n !== seq.current) return; setD({ ok: r.ok, posts: r.j.posts ?? [], privat: r.j.privat }); if (r.ok) onNick?.(r.j.nick ?? null); }, [q, onNick]);
  useEffect(() => { setD(null); load(); }, [load]);
  return <div className="v-feed">
    {!group && !profile && !fixture && <div className="v-stabs" role="tablist" aria-label="Feed">{Object.entries(TABLABEL).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}</div>}
    {!d ? <><div className="v-skel big" /><div className="v-skel big" /></> : !d.ok ? <div className="note">Der Feed ist gerade nicht erreichbar. <button type="button" className="v-act" onClick={load}>Erneut laden</button></div>
      : d.privat ? <div className="note">Dieses Profil ist privat. Beiträge sehen nur Freundinnen und Freunde.</div>
      : d.posts.length ? d.posts.map((p) => <PostCard key={p.id} p={p} onChange={load} canPin={canPin} />) : emptyText === "" ? null : <p className="v-empty">{emptyText ?? (group ? "In dieser Gruppe gibt es noch keine Beiträge." : profile ? "Noch keine Beiträge." : EMPTY[tab])}</p>}
  </div>;
}
