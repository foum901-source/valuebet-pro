"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
const ICONS: Record<string, string> = {"/live": '<circle cx="12" cy="12" r="3"/><path d="M6 6a8.5 8.5 0 0 0 0 12M18 6a8.5 8.5 0 0 1 0 12"/>', "/meine-tipps": '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', "/entdecken": '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', "/profil": '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', "/scheine": '<path d="M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6M9 12h6"/>', "/": "<path d=\"M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z\"/>", "/value": "<path d=\"M6 3h12l3 6-9 12L3 9z\"/><path d=\"M3 9h18\"/>", "/chat": "<path d=\"M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.4A8 8 0 1 1 21 12z\"/>", "/bilanz": "<path d=\"M4 20V10M10 20V4M16 20v-7M22 20H2\"/>", "/tippspiel": "<path d=\"M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z\"/>", "/rueckblick": "<path d=\"M4 20V10M10 20V4M16 20v-7M22 20H2\"/>", "/premium": "<path d=\"M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6-5.4-3-5.4 3 1.2-6L3.4 9.3l6-.7z\"/>", "/rechtliches": "<path d=\"M12 3v18M5 7h14M7 7l-3 7a3 3 0 006 0zM17 7l-3 7a3 3 0 006 0z\"/>", "/einstellungen": "<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2\"/>", "/merkliste": "<path d=\"M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z\"/>", "/ligen": "<path d=\"M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3\"/>", "/nachrichten": "<path d=\"M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM19 8h2v10a2 2 0 0 1-2 2M9 8h6M9 12h6M9 16h4\"/>", "/news": "<circle cx=\"12\" cy=\"12\" r=\"2\"/><path d=\"M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2\"/>", "/admin": "<path d=\"M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z\"/>", "/mehr": '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>' };
const MAIN = [{ h: "/", t: "Heute" }, { h: "/live", t: "Live" }, { h: "/meine-tipps", t: "Meine Tipps" }, { h: "/entdecken", t: "Entdecken" }, { h: "/profil", t: "Profil" }];
const MORE = [{ h: "/scheine", t: "Meine Scheine", d: "Quoten zusammenstellen und speichern" }, { h: "/tippspiel", t: "Tippspiel", d: "Tippen, Punkte, Rangliste" }, { h: "/rueckblick", t: "Wochenrückblick", d: "Modell, Überraschung, beste Tipper" }, { h: "/premium", t: "Free und Premium", d: "Was du bekommst" }, { h: "/rechtliches", t: "Rechtliches", d: "Impressum, Datenschutz, Hinweise" }, { h: "/einstellungen", t: "Einstellungen", d: "Telegram, Darstellung" }, { h: "/merkliste", t: "Merkliste", d: "Deine gemerkten Spiele" }, { h: "/ligen", t: "Ligen", d: "Alle Wettbewerbe und Tabellen" }, { h: "/nachrichten", t: "News", d: "Fußball-Meldungen von ESPN" }, { h: "/news", t: "Quellen", d: "Woher die Daten kommen" }];
const Icon = ({ h }: { h: string }) => <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[h] ?? "" }} />;
export default function Nav() {
  const p = usePathname(), [admin, setAdmin] = useState(false), [open, setOpen] = useState(false);
  useEffect(() => { fetch("/api/zugang/status", { cache: "no-store" }).then((r) => r.json()).then((j) => setAdmin(!!j.admin)).catch(() => {}); }, []);
  useEffect(() => { setOpen(false); }, [p]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);
  const more = admin ? [...MORE, { h: "/admin", t: "Admin", d: "Geräte freigeben" }] : MORE;
  const on = (h: string) => (h === "/" ? p === "/" : p.startsWith(h));
  const moreActive = false;
  return (<>
    {open && <div className="sheetbg" onClick={() => setOpen(false)}><div className="sheet" role="dialog" aria-label="Weitere Bereiche" onClick={(e) => e.stopPropagation()}>
      {more.map((x) => <Link key={x.h} href={x.h} className={`sheetitem ${on(x.h) ? "on" : ""}`}><span className="ic"><Icon h={x.h} /></span><span><b>{x.t}</b><small>{x.d}</small></span></Link>)}
    </div></div>}
    <nav className="bottom" aria-label="Hauptnavigation">
      {MAIN.map((x) => <Link key={x.h} href={x.h} className={on(x.h) ? "on" : ""} aria-current={on(x.h) ? "page" : undefined}><Icon h={x.h} />{x.t}</Link>)}
      
    </nav>
  </>);
}
