"use client";
import { SIcon } from "@/components/SportIcon";
import Link from "@/components/Link";
import { useState } from "react";
import FightNight from "@/components/FightNight";
import { MatchHead } from "@/components/MatchHead";
import { Tabs, tabKey, type TabDef } from "@/components/Tabs";
import { Box, FightFacts, KV, MapBar, PeriodTable, RankTable, SetMatrix, Src, StatBars, Timeline } from "@/components/parts";
import { useActions } from "@/components/useTrack";
import { useNow } from "@/components/Viewer";
import { scoreFrom, sinceMinute, type Analyse, type Detail } from "@/lib/demo";
import type { Bout } from "@/lib/fight";
import type { Ev } from "@/lib/sport";
import { evaluateThesis, verdictLabel } from "@/lib/thesis";
import { timeIn } from "@/lib/tz";
function DemoAnalyse({ a, tz }: { a: Analyse; tz: string }) {
  const [detail, setDetail] = useState(false), [diff, setDiff] = useState(false);
  return (<section className="v-box an" aria-label="Analyse"><p className="v-kern">{a.kern}</p>{!detail && <div>{a.einfach}</div>}
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "10px 0" }}>
      <div className="v-sw" role="group" aria-label="Erklärtiefe" style={{ background: "var(--s1)" }}><button type="button" className={detail ? "" : "on"} aria-pressed={!detail} onClick={() => setDetail(false)}>Einfach</button><button type="button" className={detail ? "on" : ""} aria-pressed={detail} onClick={() => setDetail(true)}>Detailliert</button></div>
      <button type="button" className="btn ghost" style={{ background: "var(--s1)" }} aria-expanded={diff} onClick={() => setDiff(!diff)}>Was hat sich geändert?</button></div>
    {diff && <div className="v-box" style={{ marginBottom: 10 }}>{a.changed ? <><KV k="Vorher" v={a.changed.vorher} /><KV k="Jetzt" v={a.changed.jetzt} /><KV k="Grund" v={a.changed.grund} /><KV k="Quelle und Zeit" v={`${a.changed.quelle} · ${timeIn(a.changed.at, tz)} Uhr`} /></> : "Seit der zuletzt gelesenen Fassung hat sich die Kernaussage nicht geändert. Bloße Textkorrekturen werden nicht gemeldet."}</div>}
    <div className="v-box" style={{ margin: 0 }}><h3>Die drei wichtigsten Einflussfaktoren</h3>
      {a.faktoren.map((f, i) => <div key={i} className="v-since"><span className="t">{i + 1}</span><span>{f.text}{detail && <small style={{ display: "block", color: "var(--mu)" }}>Beleg: {f.beleg}</small>}</span></div>)}
      <h3 style={{ marginTop: 12 }}>Was dagegen spricht</h3><div>{a.gegen}</div>
      {detail && <><h3 style={{ marginTop: 12 }}>Unsicherheit</h3><div>{a.unsicher}</div><h3 style={{ marginTop: 12 }}>Es fehlt</h3><div>{a.fehlt.join(" · ")}</div></>}
      <div className="v-src">Datenstand {timeIn(a.stand, tz)} Uhr · Demo-Daten. Einfach und Detailliert zeigen dieselben Fakten.</div></div>
    {a.premium && <div className="v-box" style={{ margin: "10px 0 0" }}><h3>Premium-Vorschau <span className="ptag">ohne Bezahlung</span></h3>{a.premium.map((p) => <div key={p} className="v-since"><span className="t">+</span><span>{p}</span></div>)}</div>}
  </section>);
}
/** Match Center der Demo: je Sportart die passenden Reiter und das passende Ergebnisformat. Alle Inhalte sind erfunden und so gekennzeichnet. */
export default function DemoCenter({ e: e0, d, card, events, archived, tz, nowIso, head, tab }: { e: Ev; d: Detail; card: Bout[]; events: Ev[]; archived: { title: string; text: string }[]; tz: string; nowIso: string; head?: boolean; tab?: string }) {
  const now = useNow(Date.parse(nowIso)), { track, onBell, onStar } = useActions();
  const [off, setOff] = useState<number[]>([]), [gone, setGone] = useState<string[]>([]), [visit, setVisit] = useState(d.lastVisitMin ?? 0);
  const names: [string, string] = [e0.a.name, e0.b.name], sc = d.timeline ? scoreFrom(d.timeline, off) : null, e: Ev = sc ? { ...e0, a: { ...e0.a, score: sc.a }, b: { ...e0.b, score: sc.b }, note: off.length ? "Korrektur: Tor zurückgenommen" : e0.note } : e0;
  const since = d.timeline ? sinceMinute(d.timeline, names, visit, off) : d.seit ?? [], last = d.timeline?.reduce((i, x, k) => (x.kind === "tor" ? k : i), -1) ?? -1;
  const r = d.result, fight = e.sport === "mma" || e.sport === "boxen", bout = card.find((b) => b.id === e.id);
  const node: Record<string, React.ReactNode> = {
    "Überblick": <>
      <Box title="Was habe ich verpasst?">{since.length ? since.map((s, i) => <div key={i} className="v-since"><span className="t">{s.t}</span><span>{s.text}</span></div>) : <div className="mu">{d.timeline ? `Seit Minute ${visit} ist nichts Wesentliches passiert.` : "Erster Besuch: noch keine Änderungen zum Vergleichen."}</div>}
        {off.length > 0 && <div className="v-since"><span className="t">!</span><span>Korrektur: Das Tor in Minute 66 wurde zurückgenommen. Stand und Zusammenfassung sind gemeinsam angepasst, die frühere Vorhersage bleibt unverändert.</span></div>}
        {d.timeline && <Src>Simulierter letzter Besuch in Minute {visit}. <button type="button" className="btn ghost" style={{ minHeight: 44, padding: "4px 10px", marginLeft: 6 }} onClick={() => setVisit(visit === 52 ? 20 : visit === 20 ? 60 : 52)}>Anderen Zeitpunkt testen</button></Src>}</Box>
      {d.timeline && <Box title="Spielverlauf" id="verlauf"><Timeline items={d.timeline.map((x, i) => ({ min: `${x.min}'`, side: x.side, kind: x.kind, label: x.kind === "tor" ? "Tor" : x.kind === "gelb" ? "Gelbe Karte" : "Rote Karte", player: x.player, off: off.includes(i) }))} />
        <Src>Demo-Schalter: <button type="button" className="btn ghost" style={{ minHeight: 44, padding: "4px 10px" }} aria-pressed={off.length > 0} onClick={() => setOff(off.length ? [] : [last])}>{off.length ? "Tor wieder gelten lassen" : "Tor in Minute 66 zurücknehmen"}</button></Src></Box>}
      {r?.kind === "team" && (e.sport === "fussball" || e.sport === "eishockey" || e.sport === "basketball") && <Box title={e.sport === "basketball" ? "Viertel" : e.sport === "eishockey" ? "Drittel" : "Abschnitte"}><PeriodTable r={r} names={names} sport={e.sport} /></Box>}
      {r?.kind === "kampf" && <Box title="Kampf"><FightFacts r={r} names={names} /></Box>}
      {d.facts && <Box>{d.facts.map((f) => <div key={f} className="v-since"><span className="t">•</span><span>{f}</span></div>)}</Box>}
    </>,
    "Statistik": <Box title="Statistik">{d.stats ? <StatBars stats={d.stats} /> : <div className="mu">Keine Statistik im Demo-Datensatz.</div>}{d.statsNote && <Src>{d.statsNote}</Src>}</Box>,
    "Aufstellung": d.lineup ? <Box title="Aufstellung"><div className="badge fl" style={{ marginBottom: 8 }}><SIcon n="check" size={14} />Bestätigt um {timeIn(d.lineup.at, tz)} Uhr</div>
      {d.lineup.changes.length ? d.lineup.changes.map((c) => <div key={c.in} className="v-since"><span className="t">↔</span><span><b>{c.pos} ({c.team}): {c.in} für {c.out}</b><small style={{ display: "block", color: "var(--mu)" }}>{c.stat}</small></span></div>) : null}<Src>{d.lineup.note}</Src></Box> : null,
    "Analyse": d.analyse ? <><DemoAnalyse a={d.analyse} tz={tz} />{fight && bout?.changed && archived.map((x) => <Box key={x.title} title={x.title}><div className="mu">{x.text}</div></Box>)}</> : null,
    "Creator": <Box title="Creator-Thesen">{(d.creator ?? []).map(({ thesis, obs, evidence, removable }) => { const o = removable && gone.includes(removable) ? {} : obs, v = evaluateThesis(thesis, o, fight ? bout?.status === "pre" ? null : bout?.startsAt ?? null : e.kickoff); return (
      <div key={thesis.id} className="v-th"><q>{thesis.text}</q><div className="mu" style={{ margin: "4px 0" }}>{thesis.author} · veröffentlicht {timeIn(thesis.publishedAt, tz)} Uhr{thesis.period ? ` · ${thesis.period}` : ""}</div>
        <span className={`badge${v.status === "eingetroffen" ? " fl" : ""}`}>{v.status === "eingetroffen" ? <SIcon n="check" size={14} /> : v.status === "nicht_eingetroffen" ? <SIcon n="x" size={14} /> : null}{verdictLabel(v.status)}</span> <span className="mu">{v.status === "offen" || v.status === "meinung" || v.status === "ungueltig" ? v.reason : evidence || v.reason}</span>
        {removable && <div style={{ marginTop: 6 }}><button type="button" className="btn ghost" style={{ minHeight: 44, padding: "4px 10px" }} aria-pressed={gone.includes(removable)} onClick={() => setGone(gone.includes(removable) ? [] : [removable])}>{gone.includes(removable) ? "Demo: Eckendaten wieder einblenden" : "Demo: Eckendaten entfernen"}</button></div>}</div>); })}
      <Src>Thesen vor Beginn werden nach dem Event am belegten Wert gemessen. Ohne Beleg bleibt die Auswertung offen. Persönliche Einschätzungen erhalten keine Wahrheitsnote.</Src></Box>,
    "Sätze": r?.kind === "tennis" ? <><Box title="Sätze"><SetMatrix r={r} names={names} /></Box>{d.stats && <Box title="Aufschlag und Return"><StatBars stats={d.stats} /></Box>}{d.facts && <Box>{d.facts.map((f) => <div key={f} className="v-since"><span className="t">•</span><span>{f}</span></div>)}</Box>}</> : null,
    "Turnierbaum": d.bracket ? <>{d.bracket.map((rd) => <Box key={rd.round} title={rd.round}>{rd.matches.map((m, i) => <div key={i} className="v-kv"><span style={{ color: "var(--tx)" }}>{m.a} gegen {m.b}</span><b>{m.live ? <span className="badge pk">läuft</span> : null} {m.score ?? "offen"}</b></div>)}</Box>)}</> : null,
    "Maps": r?.kind === "serie" ? <><Box title="Maps"><MapBar r={r} names={names} /></Box>{d.facts && <Box>{d.facts.map((f) => <div key={f} className="v-since"><span className="t">•</span><span>{f}</span></div>)}</Box>}</> : null,
    "Rangliste": r?.kind === "rangliste" ? <><Box title="Rangliste"><RankTable r={r} /></Box>{d.facts && <Box>{d.facts.map((f) => <div key={f} className="v-since"><span className="t">•</span><span>{f}</span></div>)}</Box>}</> : null,
    "Fightcard": <><FightNight card={card} events={events} tz={tz} focus={e.id} />{d.facts && <Box>{d.facts.map((f) => <div key={f} className="v-since"><span className="t">•</span><span>{f}</span></div>)}</Box>}</>,
    "Vergleich": d.compare ? <Box title={`Direktvergleich: ${names[0]} und ${names[1]}`}>{d.compare.rows.map((c) => <div key={c.label} className="v-cmp"><b className={c.a === "fehlt" ? "miss" : ""}>{c.a}</b><span className="lb">{c.label}</span><b className={c.b === "fehlt" ? "miss" : ""}>{c.b}</b></div>)}<Src>{d.compare.note}</Src></Box> : null,
  };
  const tabs: TabDef[] = d.tabs.filter((t) => node[t]).map((t) => ({ key: tabKey(t), label: t, node: node[t] }));
  return (<>
    {head && <MatchHead e={e} tz={tz} now={now} track={track?.[e.id]} onBell={onBell} onStar={onStar}>{fight && bout && <div className="vh-sub">Kampf {bout.order} von {card.length}{bout.main ? " · Hauptkampf" : ""}</div>}</MatchHead>}
    {!head && off.length > 0 && <div className="note" style={{ marginBottom: 10 }}>Demo: Das Tor in Minute 66 ist zurückgenommen, der Stand wäre {sc?.a}:{sc?.b}.</div>}
    <Tabs tabs={tabs} initial={tab} />
    {!head && <Link className="btn" href={e.href} prefetch={false} style={{ width: "100%" }}>Ganzes Match Center öffnen</Link>}
  </>);
}
