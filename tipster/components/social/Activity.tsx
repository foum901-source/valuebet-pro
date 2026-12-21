"use client";
// Aktivitätszentrum und Zeichen oben rechts (soziale Meldungen; die Event-Glocke ist getrennt).
import { useCallback, useEffect, useState } from "react";
import Link from "@/components/Link";
import { Avatar, ago, api } from "@/components/social/ui";
import { toast, useViewer } from "@/components/Viewer";
type It = { id: number; kind: string; von: string | null; avatar: string | null; ziel: { typ: string; id: string }; anzahl: number; gelesen: boolean; at: string };
const TEXT: Record<string, (n: string, k: number) => string> = {
  reply: (n, k) => `${n}${k > 1 ? ` und ${k - 1} weitere` : ""} hat geantwortet`, reaction: (n, k) => `${n}${k > 1 ? ` und ${k - 1} weitere` : ""} hat reagiert`, mention: (n) => `${n} hat dich erwähnt`,
  follow: (n, k) => `${n}${k > 1 ? ` und ${k - 1} weitere` : ""} folgt dir jetzt`, friend_request: (n) => `${n} möchte mit dir befreundet sein`, friend_accept: (n) => `${n} hat deine Freundschaftsanfrage angenommen`,
  group_invite: (n) => `${n} hat dich in eine Gruppe eingeladen`, group_request: (n, k) => `${k > 1 ? `${k} neue Beitrittsanfragen` : `${n} möchte deiner Gruppe beitreten`}`, group_post: (n, k) => `${k > 1 ? `${k} neue Beiträge` : `${n} hat etwas gepostet`} in einer deiner Gruppen`,
  duel_result: () => "Ein Fan-Duell, an dem du teilgenommen hast, ist ausgewertet", tip_result: () => "Dein Tipp war richtig: Credits gutgeschrieben", creator_post: (n, k) => `${n} hat ${k > 1 ? `${k} neue Beiträge` : "einen neuen Beitrag"} veröffentlicht`, moderation: () => "Nachricht der Moderation",
};
const href = (i: It) => i.ziel.typ === "post" ? `/community/b/${i.ziel.id}` : i.ziel.typ === "fixture" ? `/spiel/${encodeURIComponent(i.ziel.id)}#kommentare` : i.ziel.typ === "group" ? `/gruppen/${i.ziel.id}` : i.ziel.typ === "profile" ? `/u/${encodeURIComponent(i.von ?? i.ziel.id)}` : i.ziel.typ === "application" ? "/creator" : "/aktivitaet";
export function ActivityCenter() {
  const [d, setD] = useState<{ ok: boolean; items: It[] } | null>(null);
  const load = useCallback(async () => { const r = await api<{ items?: It[] }>("/api/aktivitaet"); setD({ ok: r.ok, items: r.j.items ?? [] }); }, []);
  useEffect(() => { load(); }, [load]);
  const read = async (i?: It) => { const r = await api("/api/aktivitaet", "POST", i ? { a: "read", id: i.id } : { a: "read_all" }); if (!r.ok) { toast("Konnte nicht als gelesen markiert werden. Bitte erneut versuchen."); return; } window.dispatchEvent(new Event("tp-activity")); if (!i) load(); };
  if (!d) return <div className="v-skel big" />;
  if (!d.ok) return <div className="note">Das Aktivitätszentrum ist gerade nicht erreichbar. <button type="button" className="v-act" onClick={load}>Erneut laden</button></div>;
  const unread = d.items.filter((i) => !i.gelesen).length;
  return <>
    <div className="row"><span className="mu">{unread ? `${unread} ungelesen` : "Alles gelesen"}</span>{unread > 0 && <button type="button" className="v-act" onClick={() => read()}>Alle als gelesen markieren</button>}</div>
    {d.items.length ? <ul className="v-acts">{d.items.map((i) => <li key={i.id} className={i.gelesen ? "" : "new"}><Link href={href(i)} onClick={() => { if (!i.gelesen) read(i); }}>
      {i.von ? <Avatar nick={i.von} avatar={i.avatar} size={36} /> : <span className="v-av app" aria-hidden="true">V</span>}
      <span>{!i.gelesen && <span className="sr-only">Neu: </span>}<b>{(TEXT[i.kind] ?? (() => "Neue Aktivität"))(i.von ?? "Jemand", i.anzahl)}</b><small className="mu">{ago(i.at)}</small></span></Link></li>)}</ul>
      : <p className="v-empty">Noch nichts los. Antworten, Reaktionen, Erwähnungen, neue Follower und Anfragen erscheinen hier.</p>}
    <p className="mu">Welche Meldungen du bekommst, stellst du im <Link href="/profil#bearbeiten">Profil</Link> ein. Spielerinnerungen der Glocke kommen getrennt davon per Telegram.</p>
  </>;
}
/** Zeichen oben rechts mit Zahl ungelesener Meldungen. Fragt nur, wenn sichtbar, höchstens jede Minute. */
export function ActivityBadge() {
  const [n, setN] = useState(0), [on, setOn] = useState(false), { guest } = useViewer();
  const load = useCallback(async () => { const r = await api<{ ungelesen?: number }>("/api/aktivitaet?zahl=1"); if (r.ok) { setOn(true); setN(r.j.ungelesen ?? 0); } }, []);
  // Gäste der Vorschau haben kein Aktivitätszentrum: keine Abfrage, kein Zeichen.
  useEffect(() => { if (guest) return; load(); const t = setInterval(() => { if (!document.hidden) load(); }, 60000); window.addEventListener("tp-activity", load); return () => { clearInterval(t); window.removeEventListener("tp-activity", load); }; }, [load, guest]);
  if (!on) return null;
  return <Link href="/aktivitaet" className="ib v-actbadge" aria-label={n ? `Aktivität, ${n} ungelesen` : "Aktivität"}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z" strokeLinejoin="round" /></svg>{n > 0 && <i>{n > 99 ? "99+" : n}</i>}</Link>;
}
