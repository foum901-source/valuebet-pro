import Link from "next/link";
import { getToday, topPicks, topCombos } from "@/lib/data";
import { Top, PickCard, MatchRow, pct } from "@/components/Ui";
export const revalidate = 120;
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
const TABS = [["heute", "Heute"], ["live", "Live"], ["morgen", "Morgen"], ["alle", "Alle"]] as const;
export default async function Home({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "heute" } = await searchParams;
  const t = await getToday(), live = t.matches.filter((m) => m.state === "in"), picks = topPicks(t.matches, 5), combos = topCombos(picks);
  const today = dayKey(new Date().toISOString()), tomorrow = dayKey(new Date(Date.now() + 864e5).toISOString());
  const shown = t.matches.filter((m) => tab === "live" ? m.state === "in" : tab === "morgen" ? dayKey(m.kickoff) === tomorrow : tab === "alle" ? true : dayKey(m.kickoff) === today);
  const groups = new Map<string, typeof shown>();
  shown.forEach((m) => groups.set(m.league, [...(groups.get(m.league) ?? []), m]));
  return (
    <>
      <Top updatedAt={t.updatedAt} />
      <div className="hero"><small>{t.matches.length} Spiele · {live.length} live</small><h1>Deine Spiele, sauber analysiert</h1><p>Wahrscheinlichkeiten stammen aus einem Poisson-Modell auf Basis der Tabellenwerte. Es sind keine Buchmacherquoten und keine Garantie.</p></div>
      {t.errors.length > 0 && <div className="note" style={{ marginBottom: 12 }}><b>NICHT VERFÜGBAR:</b> {t.errors.slice(0, 4).join(" · ")}{t.errors.length > 4 ? ` · +${t.errors.length - 4} weitere` : ""}</div>}
      <h2>Modell-Favoriten (5)</h2>
      {picks.length ? picks.map((p) => <PickCard key={p.id} p={p} m={p.m} />) : <div className="note">Keine ausreichend belastbaren Modellwerte. Es werden bewusst keine Tipps erfunden.</div>}
      {combos.length > 0 && <h2>Kombis aus Modell-Favoriten</h2>}
      {combos.map((c, i) => (
        <div className="card legs" key={i}>
          <div className="row"><b>Kombi {i + 1}</b><span className="odds" title="Produkt der fairen Modellquoten">{c.odds.toFixed(2)}</span></div>
          {c.legs.map((l) => <div key={l.id} className="row"><span>{l.pick} <span className="mu">· {l.m.home} – {l.m.away}</span></span><span className="mu">{pct(l.prob)}</span></div>)}
          <div className="mu" style={{ marginTop: 6 }}>Gesamtwahrscheinlichkeit {pct(c.p)} (Annahme: unabhängige Ereignisse). Faire Modellquote, keine Buchmacherquote.</div>
        </div>
      ))}
      <h2>Spiele</h2>
      <div className="seg">{TABS.map(([k, l]) => <Link key={k} href={`/?tab=${k}`} className={tab === k ? "on" : ""}>{l}{k === "live" ? ` (${live.length})` : ""}</Link>)}</div>
      {[...groups.entries()].map(([lg, ms]) => (<div key={lg}><h3 className="lg">{lg}</h3>{ms.map((m) => <MatchRow key={m.id} m={m} showLeague={false} />)}</div>))}
      {!shown.length && <div className="note">Keine Spiele in dieser Ansicht.</div>}
      <div className="note" style={{ marginTop: 16 }}>18+ | Keine Wettberatung. Wetten bergen Verlustrisiko. Hilfe: BZgA 0800 1 37 27 00. <Link href="/news" style={{ color: "var(--gold)", fontWeight: 600 }}>Datenquellen</Link></div>
    </>
  );
}
