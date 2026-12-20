"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { BRAND } from "@/lib/brand";
import type { NavCat, NavLink } from "@/lib/navtree";
const IC: Record<string, IconName> = { heute: "heute", live: "live", ligen: "ligen", nachrichten: "nachrichten", tipps: "tipps", analyse: "analyse", entdecken: "entdecken", bald: "bald", premium: "premium", profil: "profil" };
const BOTTOM: { h: string; t: string; ic: IconName }[] = [{ h: "/", t: "Heute", ic: "heute" }, { h: "/live", t: "Live", ic: "live" }, { h: "/ligen", t: "Ligen", ic: "ligen" }, { h: "/meine-tipps", t: "Tipps", ic: "tipps" }];
type View = "premium" | "free";
function Inner({ tree }: { tree: NavCat[] }) {
  const p = usePathname(), qs = useSearchParams(), router = useRouter();
  const [host, setHost] = useState(false), [view, setView] = useState<View>("premium"), [open, setOpen] = useState(false), [ex, setEx] = useState<string>("");
  const here = p + (qs.get("l") ? `?l=${qs.get("l")}` : "");
  const base = (h: string) => h.split("?")[0];
  const catOn = (c: NavCat) => (c.h === "/" ? p === "/" : p === base(c.h) || p.startsWith(base(c.h) + "/") || c.sub.some((s) => s.h !== "/" && (p === base(s.h) || p.startsWith(base(s.h) + "/"))));
  useEffect(() => { fetch("/api/zugang/status", { cache: "no-store" }).then((r) => r.json()).then((j) => setHost(!!j.admin)).catch(() => {}); fetch("/api/ansicht", { cache: "no-store" }).then((r) => r.json()).then((j) => j?.view === "free" && setView("free")).catch(() => {}); }, []);
  useEffect(() => { setOpen(false); const c = tree.find(catOn); if (c && c.sub.length) setEx(c.id); }, [p]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);
  const flip = async (v: View) => { setView(v); try { await fetch("/api/ansicht", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ view: v }) }); } catch { /* bleibt bei der Anzeige */ } router.refresh(); };
  const subOn = (s: NavLink) => (s.h.includes("?") ? here === s.h : p === s.h);
  const item = (s: NavLink) => (<Link key={s.h + s.t} href={s.h} className={`subl ${subOn(s) ? "on" : ""}`}>{s.t}{s.premium && <span className="lk" title="Premium"><Icon n="lock" /></span>}</Link>);
  return (<>
    {open && <div className="sidebg" onClick={() => setOpen(false)} />}
    <aside className={`side ${open ? "open" : ""}`} aria-label="Hauptnavigation">
      <div className="sidehead"><b>{BRAND.name}</b><button type="button" className="x" aria-label="Menü schließen" onClick={() => setOpen(false)}>×</button></div>
      <div className="sidescroll">
        {tree.map((c) => {
          const on = catOn(c), isOpen = ex === c.id, many = c.sub.length > 0, subs = c.sub.filter((s) => !s.hostOnly || host);
          return (<div key={c.id} className={`cat ${on ? "on" : ""}`}>
            <div className="catrow">
              <Link href={c.h} className="catl" aria-current={on ? "page" : undefined}><span className="ic"><Icon n={IC[c.id] ?? "entdecken"} /></span>{c.t}</Link>
              {many && <button type="button" className={`exp ${isOpen ? "o" : ""}`} aria-label={`${c.t} ${isOpen ? "einklappen" : "ausklappen"}`} aria-expanded={isOpen} onClick={() => setEx(isOpen ? "" : c.id)}><Icon n="chev" /></button>}
            </div>
            {many && isOpen && <div className="subs">{subs.map(item)}</div>}
          </div>);
        })}
      </div>
      {host && <div className="viewsw" role="group" aria-label="Ansicht als"><small>Ansicht als</small><div><button type="button" className={view === "free" ? "on" : ""} aria-pressed={view === "free"} onClick={() => flip("free")}>Free</button><button type="button" className={view === "premium" ? "on" : ""} aria-pressed={view === "premium"} onClick={() => flip("premium")}>Premium</button></div></div>}
    </aside>
    <nav className="bottom" aria-label="Schnellzugriff">
      {BOTTOM.map((x) => { const on = x.h === "/" ? p === "/" : p.startsWith(x.h); return <Link key={x.h} href={x.h} className={on ? "on" : ""} aria-current={on ? "page" : undefined}><Icon n={x.ic} />{x.t}</Link>; })}
      <button type="button" onClick={() => setOpen(true)} aria-label="Menü öffnen"><Icon n="menu" />Menü</button>
    </nav>
  </>);
}
export default function Nav({ tree }: { tree: NavCat[] }) { return <Suspense fallback={null}><Inner tree={tree} /></Suspense>; }
