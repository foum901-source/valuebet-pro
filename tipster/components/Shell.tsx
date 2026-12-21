"use client";
import Link from "@/components/Link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Mark, SIcon, isIcon, type IconName } from "@/components/SportIcon";
import { openSportPicker } from "@/components/SportPicker";
import { SpoilerReveal } from "@/components/Spoiler";
import { useViewer } from "@/components/Viewer";
import { BRAND } from "@/lib/brand";
import { AREAS, MORE, SUB, TABS, activeArea, activeSub, leagueGroups } from "@/lib/navtree";
import { inMine, mineLabel } from "@/lib/prefs";
type View = "premium" | "free";
const ic = (n: string): IconName => (isIcon(n) ? n : "info");
const THEME = { light: "#FBF6EB", dark: "#171020" } as const;
export function setTheme(n: "light" | "dark") {
  document.documentElement.dataset.theme = n;
  try { localStorage.setItem("tp_theme", n); } catch { /* ohne Speicher gilt die Wahl nur für diese Sitzung */ }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME[n]);
}
/** Öffnet das Menü (auf schmalen Bildschirmen). */
export function MenuButton() { return <button type="button" className="ib menu" aria-label="Menü öffnen" onClick={() => window.dispatchEvent(new Event("v-menu"))}><SIcon n="menu" /></button>; }
/** Rahmen der App: Leiste links (breit), fünf Ziele unten (schmal), Menü mit allen Bereichen. Gäste der Vorschau lösen keine gesperrten Abfragen aus. */
export default function Shell({ guest }: { guest: boolean }) {
  const p = usePathname(), router = useRouter(), area = activeArea(p), sub = activeSub(area, p), { mine } = useViewer();
  const [open, setOpen] = useState(false), [host, setHost] = useState(false), [view, setView] = useState<View>("premium"), [dark, setDark] = useState(false), [ex, setEx] = useState<string>("");
  useEffect(() => { setDark(document.documentElement.dataset.theme === "dark"); const on = () => setOpen(true); window.addEventListener("v-menu", on); return () => window.removeEventListener("v-menu", on); }, []);
  useEffect(() => { if (guest) return; fetch("/api/zugang/status", { cache: "no-store" }).then((r) => r.json()).then((j) => { if (!j?.admin) return; setHost(true); return fetch("/api/ansicht", { cache: "no-store" }).then((r) => r.json()).then((v) => v?.view === "free" && setView("free")); }).catch(() => {}); }, [guest]);
  useEffect(() => { setOpen(false); if (p.startsWith("/ligen")) setEx("ligen"); if (SUB[area]) setEx(area); delete document.documentElement.dataset.reveal; try { document.documentElement.dataset.spoiler = localStorage.getItem("tp_spoiler") === "1" ? "1" : "0"; } catch { /* ohne Speicher bleibt der Schutz aus */ } }, [p]);
  // Menü als Dialog: Fokus hinein, Tab bleibt im Menü, Escape schließt, danach geht der Fokus zurück zum Auslöser.
  const sheet = useRef<HTMLDivElement>(null), closeBtn = useRef<HTMLButtonElement>(null), opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; closeBtn.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); return; }
      if (e.key !== "Tab" || !sheet.current) return;
      const f = Array.from(sheet.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled])")).filter((x) => x.offsetParent !== null), cur = document.activeElement;
      if (!f.length) return;
      if (e.shiftKey && (cur === f[0] || !sheet.current.contains(cur))) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (cur === f[f.length - 1] || !sheet.current.contains(cur))) { e.preventDefault(); f[0].focus(); }
    };
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("keydown", k); if (opener.current?.isConnected) opener.current.focus(); };
  }, [open]);
  const flipTheme = () => { const n = dark ? "light" : "dark"; setDark(!dark); setTheme(n); };
  const flipView = async (v: View) => { setView(v); try { await fetch("/api/ansicht", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ view: v }) }); } catch { /* Anzeige bleibt, Server unverändert */ } router.refresh(); };
  // Im Menü stehen nur die Wettbewerbe der eigenen Sportarten. Alle anderen bleiben über "Alle Wettbewerbe" erreichbar.
  const groups = leagueGroups().filter((g) => g.top.length && inMine(g.sport, mine));
  return (<>
    <aside className="v-rail" aria-label="Hauptnavigation">
      <Link href="/" aria-label={`${BRAND.name}: zur Startseite`}><Mark /></Link>
      {AREAS.map((a) => <div key={a.id} className="v-rg"><Link href={a.h} className={`v-ri${area === a.id ? " on" : ""}`} aria-current={area === a.id && !sub ? "page" : undefined}><SIcon n={ic(a.ic)} />{a.t}</Link>
        {/* In der Leiste klappen die Unterpunkte auf, sobald man im Bereich ist. Im Menü gibt es dafür einen eigenen Knopf. */}
        {SUB[a.id] && area === a.id && <div className="v-rsub" aria-label={`${a.t}: Unterpunkte`}>{SUB[a.id].filter((s) => !guest || s.guest).map((s) => <Link key={s.id} href={s.h} className={sub === s.id && area === a.id ? "on" : ""} aria-current={sub === s.id && area === a.id ? "page" : undefined}>{s.t}</Link>)}</div>}</div>)}
      <div className="end">{host && <span className="vw" title="Ansicht als">{view === "free" ? "Free" : "Premium"}</span>}
        <button type="button" className="ib" aria-label={dark ? "Helles Design" : "Dunkles Design"} onClick={flipTheme}><SIcon n={dark ? "sonne" : "mond"} /></button></div>
    </aside>
    <nav className="v-tabs" aria-label="Hauptnavigation">{TABS.map((a) => <Link key={a.id} href={a.h} className={area === a.id ? "on" : ""} aria-current={area === a.id ? "page" : undefined}><SIcon n={ic(a.ic)} />{a.t}</Link>)}</nav>
    <SpoilerReveal />
    {open && <><div className="v-sheetbg" onClick={() => setOpen(false)} />
      <div ref={sheet} className="v-sheet" role="dialog" aria-modal="true" aria-label="Menü">
        <div className="v-sheet-h"><b>{BRAND.name}</b><button ref={closeBtn} type="button" className="ib" aria-label="Menü schließen" onClick={() => setOpen(false)}><SIcon n="x" /></button></div>
        <div className="v-sheet-b">
          <div className="v-mg">Sport</div>
          {AREAS.slice(0, 4).map((a) => a.id !== "ligen" ? <Link key={a.id} href={a.h} className={`v-ml${area === a.id ? " on" : ""}`}><SIcon n={ic(a.ic)} />{a.id === "news" ? "Nachrichten" : a.t}</Link> : (
            <div key={a.id}><div className="v-mrow"><Link href="/ligen" className={`v-ml${area === "ligen" ? " on" : ""}`}><SIcon n="ligen" />Ligen und Tabellen</Link>
              <button type="button" className="ib rot" aria-expanded={ex === "ligen"} aria-label={ex === "ligen" ? "Ligen einklappen" : "Ligen ausklappen"} onClick={() => setEx(ex === "ligen" ? "" : "ligen")}><SIcon n="chev" /></button></div>
              {ex === "ligen" && groups.map((g) => <div key={g.sport} data-sport={g.sport}><div className="v-mg" style={{ paddingLeft: 38 }}>{g.label}</div><div className="v-msub">{g.top.map((l) => <Link key={l.slug} href={`/ligen/${l.slug}`} className={`v-ml${p === `/ligen/${l.slug}` ? " on" : ""}`}>{l.name}<small>{l.country}</small></Link>)}</div></div>)}
              {ex === "ligen" && mine && <div className="v-msub"><Link href="/ligen?alle=1" className="v-ml" style={{ color: "var(--pk)" }}>Alle Wettbewerbe</Link></div>}</div>))}
          <div className="v-mg">Dein Bereich</div>
          {AREAS.slice(4).map((a) => !SUB[a.id] ? <Link key={a.id} href={a.h} className={`v-ml${area === a.id ? " on" : ""}`}><SIcon n={ic(a.ic)} />{a.t}</Link> : (
            <div key={a.id}><div className="v-mrow"><Link href={a.h} className={`v-ml${area === a.id ? " on" : ""}`}><SIcon n={ic(a.ic)} />{a.t}</Link>
              <button type="button" className="ib rot" aria-expanded={ex === a.id} aria-label={ex === a.id ? `${a.t} einklappen` : `${a.t} ausklappen`} onClick={() => setEx(ex === a.id ? "" : a.id)}><SIcon n="chev" /></button></div>
              {ex === a.id && <div className="v-msub">{SUB[a.id].filter((s) => !guest || s.guest).map((s) => <Link key={s.id} href={s.h} className={`v-ml${sub === s.id && area === a.id ? " on" : ""}`}>{s.t}</Link>)}</div>}</div>))}
          <button type="button" className="v-ml" data-menu-sports="1" onClick={() => { setOpen(false); openSportPicker(); }}><SIcon n="zahnrad" />Meine Sportarten<small>{mineLabel(mine)}</small></button>
          <div className="v-mg">Mehr</div>
          {MORE.filter((m) => (m.hostOnly ? host : !guest || m.guestOk)).map((m) => <Link key={m.h} href={m.h} className={`v-ml${p === m.h ? " on" : ""}`}><SIcon n={ic(m.ic)} />{m.t}</Link>)}
          <div className="v-mg">Darstellung</div>
          <div className="v-sw" role="group" aria-label="Design"><button type="button" className={dark ? "" : "on"} aria-pressed={!dark} onClick={() => dark && flipTheme()}><SIcon n="sonne" size={18} />Hell</button><button type="button" className={dark ? "on" : ""} aria-pressed={dark} onClick={() => !dark && flipTheme()}><SIcon n="mond" size={18} />Dunkel</button></div>
          {host && <><div className="v-mg">Ansicht als (nur Host)</div><div className="v-sw" role="group" aria-label="Ansicht als"><button type="button" className={view === "free" ? "on" : ""} aria-pressed={view === "free"} onClick={() => flipView("free")}>Free</button><button type="button" className={view === "premium" ? "on" : ""} aria-pressed={view === "premium"} onClick={() => flipView("premium")}>Premium</button></div></>}
        </div></div></>}
  </>);
}
