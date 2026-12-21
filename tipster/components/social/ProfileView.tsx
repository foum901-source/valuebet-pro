"use client";
// Öffentliches Sportprofil: Bild, Name, Biografie, Lieblingsvereine und Sportarten, Zahlen, Abzeichen, Beziehung (Folgen, Freundschaft, Blockieren),
// Beiträge und, nur wenn die Person das will, ihre Tipps. Privat: nur Name und Bild für Nicht-Freunde.
import { useCallback, useEffect, useState } from "react";
import Link from "@/components/Link";
import { toast } from "@/components/Viewer";
import { Avatar, api, Menu } from "@/components/social/ui";
import { Feed } from "@/components/social/Post";
import { SPORTS } from "@/lib/sport";
import { SHOP } from "@/lib/economy-config";
type P = { profil: { nick: string; avatar: string | null; bio: string | null; fav_teams: string[]; fav_sports: string[]; privat: boolean; creator: boolean; verified: boolean; seit: string; tipsOeffentlich: boolean }; offen: boolean; selbst: boolean; zahlen: { follower: number; folgt: number; beitraege: number; freunde: number }; beziehung: { folge: boolean; freund: boolean; anfrage: "gesendet" | "erhalten" | null; blockiert: boolean; stumm: boolean }; abzeichen: string[]; tipps: { fixture_id: string; pick: string; kickoff: string; home: string | null; away: string | null }[] | null };
const PICK: Record<string, string> = { H: "Heimsieg", D: "Unentschieden", A: "Auswärtssieg" };
export default function ProfileView({ nick }: { nick: string }) {
  const [d, setD] = useState<{ ok: boolean; status: number; p?: P } | null>(null), [busy, setBusy] = useState(false);
  const load = useCallback(async () => { const r = await api<P>(`/api/profil?nick=${encodeURIComponent(nick)}`); setD({ ok: r.ok, status: r.status, p: r.ok ? r.j : undefined }); }, [nick]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div className="v-skel big" />;
  if (!d.ok || !d.p) return <div className="note">{d.status === 404 ? "Dieses Profil gibt es nicht." : "Das Profil ist gerade nicht erreichbar."} <Link href="/community" style={{ fontWeight: 600 }}>Zur Community</Link></div>;
  const p = d.p, rel = p.beziehung;
  const act = async (a: string, ok: string) => { setBusy(true); const r = await api("/api/social", "POST", { a, nick }); setBusy(false); if (r.ok) { toast(ok); load(); } else toast(r.j.text ?? "Das hat nicht geklappt."); };
  const ring = p.abzeichen.find((x) => x.startsWith("rahmen-"))?.replace("rahmen-", "") ?? null;
  const badges = p.abzeichen.filter((x) => x.startsWith("abzeichen-")).map((x) => SHOP.find((s) => s.id === x)?.name).filter(Boolean);
  return <>
    <section className={`v-prof${p.abzeichen.includes("design-nacht") ? " nacht" : ""}`}>
      <Avatar nick={p.profil.nick} avatar={p.profil.avatar} size={88} ring={ring} />
      <div className="v-prof-m">
        <h1>{p.profil.nick}{p.profil.verified ? <span className="v-ver" title="Verifizierter Creator">✓</span> : p.profil.creator ? <span className="v-crt">Creator</span> : null}</h1>
        <div className="v-stats"><span><b>{p.zahlen.follower}</b> Follower</span><span><b>{p.zahlen.folgt}</b> folgt</span><span><b>{p.zahlen.freunde}</b> Freunde</span><span><b>{p.zahlen.beitraege}</b> Beiträge</span></div>
        {p.offen && p.profil.bio && <p className="v-bio">{p.profil.bio}</p>}
        {badges.length > 0 && <div className="v-badges">{badges.map((b) => <span key={b} className="v-badge">{b}</span>)}</div>}
        {p.offen && (p.profil.fav_teams.length > 0 || p.profil.fav_sports.length > 0) && <div className="v-favs">{p.profil.fav_sports.map((s) => <span key={s} className="pill">{SPORTS.find((x) => x.key === s)?.label ?? s}</span>)}{p.profil.fav_teams.map((t) => <span key={t} className="pill">{t}</span>)}</div>}
        <div className="v-prof-a">
          {p.selbst ? <Link href="/profil#bearbeiten" className="btn ghost">Profil bearbeiten</Link> : rel.blockiert ? <button type="button" className="btn ghost" disabled={busy} onClick={() => act("unblock", "Blockierung aufgehoben")}>Blockierung aufheben</button> : <>
            <button type="button" className={`btn${rel.folge ? " ghost" : ""}`} disabled={busy} onClick={() => act(rel.folge ? "unfollow" : "follow", rel.folge ? "Nicht mehr gefolgt" : "Du folgst jetzt")}>{rel.folge ? "Gefolgt" : "Folgen"}</button>
            {rel.freund ? <button type="button" className="btn ghost" disabled={busy} onClick={() => { if (confirm("Freundschaft beenden?")) act("unfriend", "Freundschaft beendet"); }}>Freunde</button>
              : rel.anfrage === "erhalten" ? <><button type="button" className="btn" disabled={busy} onClick={() => act("accept", "Ihr seid jetzt befreundet")}>Anfrage annehmen</button><button type="button" className="btn ghost" disabled={busy} onClick={() => act("decline", "Anfrage abgelehnt")}>Ablehnen</button></>
              : rel.anfrage === "gesendet" ? <button type="button" className="btn ghost" disabled={busy} onClick={() => act("decline", "Anfrage zurückgezogen")}>Anfrage gesendet</button>
              : <button type="button" className="btn ghost" disabled={busy} onClick={() => act("friend", "Freundschaftsanfrage gesendet")}>Freund hinzufügen</button>}
            <Menu label="Weitere Aktionen"><button type="button" role="menuitem" onClick={() => act(rel.stumm ? "unmute" : "mute", rel.stumm ? "Stummschaltung aufgehoben" : "Stummgeschaltet: Beiträge erscheinen nicht mehr")}>{rel.stumm ? "Stummschaltung aufheben" : "Stummschalten"}</button><button type="button" role="menuitem" onClick={() => { if (confirm(`${nick} blockieren?`)) act("block", "Blockiert"); }}>Blockieren</button></Menu>
          </>}
        </div>
      </div>
    </section>
    {!p.offen ? <div className="note">Dieses Profil ist privat. Mehr sehen nur Freundinnen und Freunde.</div> : <>
      {p.tipps && <section className="v-box"><h2 className="v-h2">{p.selbst && !p.profil.tipsOeffentlich ? "Meine Tipps (nur für dich sichtbar)" : "Prognosehistorie"}</h2>{p.tipps.length ? <ul className="v-tiplist">{p.tipps.map((t) => <li key={t.fixture_id}><Link href={`/spiel/${encodeURIComponent(t.fixture_id)}`}>{t.home} gegen {t.away}</Link><span>{PICK[t.pick] ?? t.pick}</span><span className="mu">{new Date(t.kickoff).toLocaleDateString("de-DE", { day: "numeric", month: "short" })}</span></li>)}</ul> : <p className="mu">Noch keine Tipps.</p>}</section>}
      <h2 className="v-h2">Beiträge</h2><Feed profile={nick} />
    </>}
  </>;
}
