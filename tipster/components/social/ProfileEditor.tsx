"use client";
// Eigenes Profil bearbeiten: Name, Profilbild (Farbe und Zeichen), Biografie, Lieblingsvereine und Sportarten, Privatsphäre,
// Tipps veröffentlichen, soziale Benachrichtigungen. Speichern zeigt Erfolg nur nach bestätigter Antwort.
import { useCallback, useEffect, useState } from "react";
import Link from "@/components/Link";
import { toast } from "@/components/Viewer";
import { Avatar, AV_COLORS, api } from "@/components/social/ui";
import { SPORTS } from "@/lib/sport";
type Me = { nick: string | null; profil: { bio: string | null; avatar: string | null; fav_teams: string[]; fav_sports: string[]; is_private: boolean; tips_public: boolean; notify: Record<string, boolean>; role: string; verified: boolean } | null; zahlen?: { follower: number; folgt: number; beitraege: number; freunde: number }; credits: number | null; premiumBis: string | null; rolle: string };
const SIGNS = ["⚽", "🏒", "🏀", "🥊", "🎾", "🎮", "⭐", "🔥", "🦊", "🦁"];
const NOTIFY = [["reply", "Antworten"], ["reaction", "Reaktionen und Gefällt mir"], ["mention", "Erwähnungen"], ["follow", "Neue Follower"], ["friend_request", "Freundschaftsanfragen"], ["group_invite", "Gruppeneinladungen"], ["group_post", "Neue Gruppenbeiträge"], ["duel_result", "Ergebnisse von Fan-Duellen"], ["tip_result", "Ergebnisse deiner Tipps"], ["creator_post", "Beiträge gefolgter Creator"]] as const;
export default function ProfileEditor() {
  const [d, setD] = useState<Me | null>(null), [err, setErr] = useState(false), [nick, setNick] = useState(""), [bio, setBio] = useState(""), [teams, setTeams] = useState(""), [sports, setSports] = useState<string[]>([]);
  const [color, setColor] = useState(0), [sign, setSign] = useState<string | null>(null), [priv, setPriv] = useState(false), [tips, setTips] = useState(false), [notify, setNotify] = useState<Record<string, boolean>>({}), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const r = await api<Me>("/api/profil"); if (!r.ok) { setErr(true); return; }
    const p = r.j.profil; setD(r.j); setNick(r.j.nick ?? ""); setBio(p?.bio ?? ""); setTeams((p?.fav_teams ?? []).join(", ")); setSports(p?.fav_sports ?? []); setPriv(!!p?.is_private); setTips(!!p?.tips_public); setNotify(p?.notify ?? {});
    const m = p?.avatar ? /^c([0-9]):(.+)$/u.exec(p.avatar) : null; setColor(m ? Number(m[1]) : 0); setSign(m ? m[2] : null);
  }, []);
  useEffect(() => { load(); }, [load]);
  if (err) return <div className="note">Das Profil ist gerade nicht erreichbar. <button type="button" className="v-act" onClick={() => { setErr(false); load(); }}>Erneut laden</button></div>;
  if (!d) return <div className="v-skel big" />;
  const save = async () => {
    setBusy(true); setMsg("");
    const r = await api("/api/profil", "POST", { ...(nick !== d.nick ? { nick } : {}), bio, avatar: sign ? `c${color}:${sign}` : null, fav_teams: teams.split(",").map((t) => t.trim()).filter(Boolean), fav_sports: sports, is_private: priv, tips_public: tips, notify });
    setBusy(false);
    if (r.ok) { toast("Profil gespeichert"); load(); } else setMsg(r.j.text ?? "Nicht gespeichert.");
  };
  return <section className="v-box" id="bearbeiten" aria-label="Profil bearbeiten">
    <div className="v-prof-edit-h"><Avatar nick={nick || "?"} avatar={sign ? `c${color}:${sign}` : null} size={72} /><div><h2 className="v-h2" style={{ margin: 0 }}>{d.nick ?? "Noch kein Name"}</h2>{d.nick && <Link href={`/u/${encodeURIComponent(d.nick)}`} className="mu">Öffentliches Profil ansehen</Link>}{d.zahlen && <div className="v-stats"><span><b>{d.zahlen.follower}</b> Follower</span><span><b>{d.zahlen.freunde}</b> Freunde</span><span><b>{d.zahlen.beitraege}</b> Beiträge</span></div>}</div></div>
    <label className="v-field" id="name"><span>Öffentlicher Name</span><input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} placeholder="z. B. Derbyfan" /></label>
    <div className="v-field"><span>Profilbild</span><div className="v-swatches" role="radiogroup" aria-label="Farbe">{AV_COLORS.map((c, i) => <button key={c} type="button" role="radio" aria-checked={color === i} aria-label={`Farbe ${i + 1}`} className={color === i ? "on" : ""} style={{ background: c }} onClick={() => { setColor(i); if (!sign) setSign(SIGNS[0]); }} />)}</div>
      <div className="v-signs" role="radiogroup" aria-label="Zeichen"><button type="button" role="radio" aria-checked={!sign} className={!sign ? "on" : ""} onClick={() => setSign(null)}>Aa</button>{SIGNS.map((s) => <button key={s} type="button" role="radio" aria-checked={sign === s} className={sign === s ? "on" : ""} onClick={() => setSign(s)}>{s}</button>)}</div></div>
    <label className="v-field"><span>Biografie</span><textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} rows={3} placeholder="Ein, zwei Sätze über dich als Sportfan" /><small className="mu">{bio.length}/280</small></label>
    <label className="v-field"><span>Lieblingsvereine (mit Komma getrennt)</span><input value={teams} onChange={(e) => setTeams(e.target.value)} maxLength={400} placeholder="z. B. Werder Bremen, Eisbären Berlin" /></label>
    <div className="v-field"><span>Lieblingssportarten</span><div className="v-kinds">{SPORTS.map((s) => <button key={s.key} type="button" className={`pill${sports.includes(s.key) ? " on" : ""}`} aria-pressed={sports.includes(s.key)} onClick={() => setSports(sports.includes(s.key) ? sports.filter((x) => x !== s.key) : [...sports, s.key])}>{s.label}</button>)}</div></div>
    <label className="v-check"><input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} /><span><b>Privates Profil</b><small className="mu">Bio, Vereine, Beiträge und Tipps sehen nur Freundinnen und Freunde.</small></span></label>
    <label className="v-check"><input type="checkbox" checked={tips} onChange={(e) => setTips(e.target.checked)} /><span><b>Meine Tipps veröffentlichen</b><small className="mu">Standardmäßig aus. Dann sehen andere deine Prognosehistorie im Profil.</small></span></label>
    <details className="v-field"><summary>Benachrichtigungen im Aktivitätszentrum</summary>{NOTIFY.map(([k, l]) => <label key={k} className="v-check"><input type="checkbox" checked={notify[k] !== false} onChange={(e) => setNotify({ ...notify, [k]: e.target.checked })} /><span>{l}</span></label>)}<p className="mu">Die Glocke an Spielen ist davon getrennt.</p></details>
    {msg && <div className="v-err" role="alert">{msg}</div>}
    <div className="row"><span className="mu">{d.credits !== null ? <Link href="/credits">{d.credits} Fan Credits</Link> : null}{d.premiumBis ? ` · PRO AI bis ${new Date(d.premiumBis).toLocaleDateString("de-DE")}` : ""}</span><button type="button" className="btn" disabled={busy || nick.trim().length < 2} onClick={save}>{busy ? "Speichert …" : "Speichern"}</button></div>
  </section>;
}
