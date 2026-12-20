"use client";
import Link from "@/components/Link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SIcon } from "@/components/SportIcon";
import { FavStar } from "@/components/Fav";
import { useViewer } from "@/components/Viewer";
import { leagueGroups } from "@/lib/navtree";
import { allOn, hiddenCount, inMine } from "@/lib/prefs";
import type { SportKey } from "@/lib/sport";
const KEY = "tp_lgopen";
/** Wettbewerbe als klar gegliederte Gruppen je Sportart. Ein Tipp auf den Namen öffnet die Liga, der Pfeil daneben klappt nur die Gruppe ein oder aus.
 *  Die Gruppe der gerade offenen Liga bleibt offen, auch bei Direktlink, Zurück und Neuladen. */
export default function LeagueNav() {
  const p = usePathname(), sp = useSearchParams(), { mine: my } = useViewer(), all = allOn(my, sp.get("alle") === "1"), every = leagueGroups(), cur = p.startsWith("/ligen/") ? decodeURIComponent(p.split("/")[2] ?? "") : "";
  const mine = every.find((g) => [...g.top, ...g.rest].some((l) => l.slug === cur))?.sport;
  // Persönliche Sportauswahl: nur die eigenen Sportarten. Die Sportart der gerade geöffneten Liga bleibt immer sichtbar (Direktlink), der Schalter zeigt alle.
  const groups = every.filter((g) => all || inMine(g.sport, my) || g.sport === mine);
  const flipHref = () => { const q = new URLSearchParams(sp.toString()); if (all) q.delete("alle"); else q.set("alle", "1"); const s = q.toString(); return s ? `${p}?${s}` : p; };
  const [shut, setShut] = useState<SportKey[]>([]), [more, setMore] = useState(false);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(v)) setShut(v.filter((x) => every.some((g) => g.sport === x))); } catch { /* Standard: alles offen */ } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (mine && every.find((g) => g.sport === mine)?.rest.some((l) => l.slug === cur)) setMore(true); }, [cur]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = (s: SportKey) => { const n = shut.includes(s) ? shut.filter((x) => x !== s) : [...shut, s]; setShut(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* gilt für diese Ansicht */ } };
  const row = (l: { slug: string; name: string; country: string }) => <div key={l.slug} className="v-mrow"><Link href={`/ligen/${l.slug}`} className={`v-ml${cur === l.slug ? " on" : ""}`} aria-current={cur === l.slug ? "page" : undefined}>{l.name}<small>{l.country}</small></Link><FavStar slug={l.slug} /></div>;
  return (<nav aria-label="Wettbewerbe">{groups.map((g) => { const open = g.sport === mine || !shut.includes(g.sport); return (<div key={g.sport} data-sport={g.sport}>
    <div className="v-mrow"><Link href={`/ligen#${g.sport}`} className="v-ml" style={{ fontSize: 15 }}><SIcon n={g.sport} />{g.label}<small>{g.top.length + g.rest.length || "noch keine"}</small></Link>
      <button type="button" className="ib rot" aria-expanded={open} aria-label={`${g.label} ${open ? "einklappen" : "ausklappen"}`} onClick={() => flip(g.sport)}><SIcon n="chev" /></button></div>
    {open && <div className="v-msub">{g.top.length ? g.top.map(row) : <Link href={g.sport === "mma" ? "/demo/kampfabend" : `/demo?s=${g.sport}`} className="v-ml"><span>Noch keine Datenquelle<small style={{ display: "block", marginLeft: 0 }}>{g.sport === "mma" ? "Demo-Kampfabend ansehen" : "Demo-Sportabend ansehen"}</small></span></Link>}
      {g.rest.length > 0 && (more ? g.rest.map(row) : <button type="button" className="v-ml" style={{ border: 0, background: "none", width: "100%", cursor: "pointer", color: "var(--pk)" }} onClick={() => setMore(true)}>Weitere {g.rest.length} Wettbewerbe</button>)}</div>}</div>); })}
    {my && <Link href={flipHref()} scroll={false} prefetch={false} className="v-ml" data-scope-flip="1" style={{ color: "var(--pk)" }}>{all ? "Nur meine Sportarten zeigen" : `Alle Sportarten zeigen (${hiddenCount(my)} weitere)`}</Link>}</nav>);
}
