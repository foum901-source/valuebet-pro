"use client";
import Link from "@/components/Link";
import { useCallback, useEffect, useRef, useState } from "react";
type Tip = { nick: string; pick: "H" | "D" | "A"; reason: string | null; mine: boolean; copied: boolean; likes: number; liked: boolean; copies: number };
const post = async (url: string, body: unknown) => { const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null); const j = await r?.json().catch(() => null); return { ok: !!r?.ok, text: (j?.text as string | undefined) ?? (r?.ok ? "" : "Das hat nicht geklappt.") }; };
const NeedNick = () => <div className="mu">Wähle zuerst einen Namen auf der Seite <Link href="/tippspiel" style={{ color: "var(--gold)", fontWeight: 600 }}>Tippspiel</Link>.</div>;

/** Tippspiel zum Spiel: nur Punkte, kein Geld. Tipp mit kurzer Begründung, Likes und Übernehmen. */
export function TipBox({ fixture, home, away, open, kickoff }: { fixture: string; home: string; away: string; open: boolean; kickoff?: string }) {
  const [d, setD] = useState<{ aktiv: boolean; nick?: string | null; tips?: Tip[]; privat?: number } | null>(null), [reason, setReason] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => fetch(`/api/tipp?f=${encodeURIComponent(fixture)}`, { cache: "no-store" }).then((r) => r.json()).then(setD).catch(() => setD({ aktiv: false })), [fixture]);
  useEffect(() => { load(); }, [load]);
  const act = async (body: Record<string, unknown>) => { setBusy(true); setMsg(""); const r = await post("/api/tipp", { f: fixture, d: kickoff ? new Date(kickoff).toISOString().slice(0, 10).replaceAll("-", "") : undefined, ...body }); if (!r.ok) setMsg(r.text); else if (body.a === undefined) setReason(""); await load(); setBusy(false); };
  if (!d) return <div className="note">Lade Tippspiel…</div>;
  if (!d.aktiv) return <div className="note">Das Tippspiel ist gerade nicht erreichbar.</div>;
  const mine = d.tips?.find((t) => t.mine), L = { H: home, D: "Remis", A: away } as const;
  return (<div className="card">
    <div className="mu" style={{ marginBottom: 8 }}>{open ? "Tippe den Ausgang. Schwerer Tipp = mehr Punkte. Nur Punkte, kein Geld. Änderbar bis Anpfiff." : "Tippen ist geschlossen."}</div>
    {!d.nick ? <NeedNick /> : <>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>{(["H", "D", "A"] as const).map((k) => <button key={k} type="button" disabled={busy || !open} aria-pressed={mine?.pick === k} onClick={() => act({ pick: k, reason })} className={`pill ${mine?.pick === k ? "on" : ""}`} style={{ textAlign: "center", padding: "10px 6px", whiteSpace: "normal" }}>{L[k]}</button>)}</div>
      {open && <input value={reason} maxLength={140} onChange={(e) => setReason(e.target.value)} placeholder="Kurze Begründung (optional, höchstens 140 Zeichen)" aria-label="Begründung" style={{ width: "100%", boxSizing: "border-box", marginTop: 8, padding: 10, borderRadius: 12, border: "1px solid var(--bd)", background: "var(--s1)", color: "var(--tx)", fontSize: 16 }} />}
    </>}
    {msg && <div style={{ marginTop: 8, color: "var(--bad)" }} role="alert">{msg}</div>}
    {d.tips && d.tips.length > 0 && <div style={{ marginTop: 12 }}>{d.tips.map((t) => <div key={t.nick} className="row" style={{ alignItems: "flex-start", borderTop: "1px solid var(--bd)", padding: "8px 0" }}>
      <span style={{ flex: 1 }}><b>{t.nick}</b>{t.mine ? " (du)" : ""} <span className="mu">tippt</span> <b>{L[t.pick]}</b>{t.copied && <span className="mu"> · übernommen</span>}{t.reason && <div className="mu">{t.reason}</div>}</span>
      <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <button type="button" className="pill" disabled={busy || t.mine} aria-pressed={t.liked} onClick={() => act({ a: "like", nick: t.nick })}>{t.liked ? "♥" : "♡"} {t.likes}</button>
        {!t.mine && open && <button type="button" className="pill" disabled={busy} onClick={() => act({ a: "copy", nick: t.nick })} title="Diesen Tipp als eigenen übernehmen">Übernehmen{t.copies ? ` · ${t.copies}` : ""}</button>}
        {(t.mine || !open) && t.copies > 0 && <span className="mu">{t.copies}× übernommen</span>}
      </span></div>)}</div>}
    {!!d.privat && <p className="mu" style={{ marginTop: 8 }}>{d.privat === 1 ? "Ein weiterer Tipp ist privat." : `${d.privat} weitere Tipps sind privat.`} Ob deine Tipps öffentlich sind, stellst du im Profil ein.</p>}
  </div>);
}
const EMO = [["fire", "🔥"], ["shock", "😮"], ["laugh", "😂"], ["sad", "😢"], ["clap", "👏"]] as const;
export function Reactions({ fixture }: { fixture: string }) {
  const [d, setD] = useState<{ aktiv: boolean; counts?: Record<string, number>; mine?: string | null } | null>(null), [busy, setBusy] = useState(false);
  const load = useCallback(() => fetch(`/api/reaktion?f=${encodeURIComponent(fixture)}`, { cache: "no-store" }).then((r) => r.json()).then(setD).catch(() => setD({ aktiv: false })), [fixture]);
  useEffect(() => { load(); }, [load]);
  if (!d?.aktiv) return null;
  return <div className="scroll" role="group" aria-label="Reaktionen">{EMO.map(([k, e]) => <button key={k} type="button" disabled={busy} aria-pressed={d.mine === k} className={`pill ${d.mine === k ? "on" : ""}`} onClick={async () => { setBusy(true); await post("/api/reaktion", { f: fixture, emoji: k }); await load(); setBusy(false); }}>{e} {d.counts?.[k] ?? 0}</button>)}</div>;
}
const ago = (iso: string) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return m < 1 ? "gerade eben" : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : `vor ${Math.round(m / 1440)} Tg.`; };
type Cm = { id: string; parent: string | null; nick: string; body: string; at: string; mine: boolean; r?: Record<string, number>; meine?: string | null };
/** Kommentare direkt unter jedem Spiel (V6.2): Feld oben, darunter die Diskussion mit Antworten (eine Ebene) und Reaktionen je Kommentar.
 *  Antworten und Reaktionen erscheinen, sobald die Datenbank sie kann. Bis dahin sagt die App das offen. */
export function Comments({ fixture }: { fixture: string }) {
  const [d, setD] = useState<{ aktiv: boolean; antworten?: boolean; reaktionen?: boolean; nick?: string | null; comments?: Cm[] } | null>(null), [text, setText] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [reply, setReply] = useState<string | null>(null), [rtext, setRtext] = useState("");
  const load = useCallback(() => fetch(`/api/kommentar?f=${encodeURIComponent(fixture)}`, { cache: "no-store" }).then((r) => r.json()).then(setD).catch(() => setD({ aktiv: false })), [fixture]);
  useEffect(() => { load(); }, [load]);
  // Sperre per Ref: zweimal schnell Eingabe drücken schickt nur einmal (der Zustand busy ist im selben Moment noch nicht aktualisiert). Vor jedem frühen return (Hook-Reihenfolge).
  const sending = useRef(false);
  if (!d) return <div className="note">Lade Kommentare…</div>;
  if (!d.aktiv) return <div className="note">Kommentare sind gerade nicht erreichbar.</div>;
  const send = async (body: string, parent?: string) => { if (sending.current) return; if (!body.trim()) { setMsg("Schreibe zuerst etwas."); return; } sending.current = true; setBusy(true); setMsg(""); const r = await post("/api/kommentar", { f: fixture, body, ...(parent ? { parent } : {}) }); if (r.ok) { if (parent) { setRtext(""); setReply(null); } else setText(""); } else setMsg(r.text); await load(); setBusy(false); sending.current = false; };
  const react = async (c: Cm, k: string) => { setBusy(true); const r = await post("/api/kommentar", { a: "react", id: c.id, emoji: c.meine === k ? null : k }); if (!r.ok) setMsg(r.text); await load(); setBusy(false); };
  const all = d.comments ?? [], tops = all.filter((c) => !c.parent), kids = (id: string) => all.filter((c) => c.parent === id).sort((a, b) => a.at.localeCompare(b.at));
  const input = (v: string, set: (s: string) => void, label: string, ph: string, go: () => void) => <div className="v-cin"><input value={v} maxLength={300} onChange={(e) => { set(e.target.value); setMsg(""); }} onKeyDown={(e) => { if (e.key === "Enter") go(); }} placeholder={ph} aria-label={label} enterKeyHint="send" /><button type="button" className="btn" disabled={busy || !v.trim()} onClick={go}>Senden</button></div>;
  const one = (c: Cm, child = false) => (<div key={c.id} className={`v-cm${child ? " kid" : ""}`}>
    <div className="h"><b>{c.nick}{c.mine ? " (du)" : ""}</b><span className="mu">{ago(c.at)}</span></div>
    <div className="t">{c.body}</div>
    <div className="a">
      {d.reaktionen && EMO.map(([k, e]) => <button key={k} type="button" className={`v-rc${c.meine === k ? " on" : ""}`} aria-pressed={c.meine === k} aria-label={`Reaktion ${e}, ${c.r?.[k] ?? 0}`} disabled={busy} onClick={() => react(c, k)}>{e}{c.r?.[k] ? <i>{c.r[k]}</i> : null}</button>)}
      {d.antworten && !child && d.nick && <button type="button" className="v-rc txt" onClick={() => { setReply(reply === c.id ? null : c.id); setRtext(""); }} aria-expanded={reply === c.id}>Antworten{kids(c.id).length ? ` · ${kids(c.id).length}` : ""}</button>}
      {!c.mine && <button type="button" className="v-rc txt" onClick={async () => { await post("/api/kommentar", { a: "report", id: c.id }); await load(); }}>Melden</button>}
    </div>
    {!child && kids(c.id).map((k) => one(k, true))}
    {!child && reply === c.id && input(rtext, setRtext, `Antwort an ${c.nick}`, `Antwort an ${c.nick}`, () => send(rtext, c.id))}
  </div>);
  return (<section className="v-comments" aria-label="Kommentare">
    {!d.nick ? <NeedNick /> : input(text, setText, "Kommentar zu diesem Spiel", "Was sagst du zu diesem Spiel?", () => send(text))}
    {msg && <div style={{ marginTop: 8, color: "var(--bad)" }} role="alert">{msg}</div>}
    <p className="mu">Sachliche Kritik ist willkommen. Beleidigungen und Links werden abgelehnt (Pause 1, dann 3, dann 6 Stunden).{!d.antworten || !d.reaktionen ? " Antworten und Reaktionen auf einzelne Kommentare werden gerade freigeschaltet." : ""}</p>
    {tops.length ? tops.map((c) => one(c)) : <div className="mu" style={{ marginTop: 8 }}>Noch keine Kommentare. Schreib den ersten.</div>}
  </section>);
}
