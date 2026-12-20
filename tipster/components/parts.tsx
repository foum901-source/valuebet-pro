import type { ReactNode } from "react";
import { afterOvertime, cardSum, fightOutcome, officialFinal, ranked, regulation, seriesScore, setDone, setsWon, completedRounds, type FightResult, type RankResult, type SeriesResult, type TeamResult, type TennisResult } from "@/lib/result";
// Bausteine des Match Centers ohne eigenen Zustand: funktionieren auf dem Server und im Browser. Jede Sportart hat ihr eigenes Ergebnisformat.
export const Box = ({ title, children, an, id }: { title?: string; children: ReactNode; an?: boolean; id?: string }) => <section className={`v-box${an ? " an" : ""}`} id={id}>{title && <h3>{title}</h3>}{children}</section>;
export const Src = ({ children }: { children: ReactNode }) => <div className="v-src">{children}</div>;
const dash = (v: number | null) => (v == null ? "–" : v);
/** Abschnitte eines Mannschaftsspiels (Halbzeiten, Drittel, Viertel) mit getrennter Verlängerung und getrenntem Penalty- oder Elfmeterschießen. */
export function PeriodTable({ r, names, sport }: { r: TeamResult; names: [string, string]; sport: "fussball" | "eishockey" | "basketball" }) {
  const fin = officialFinal(r, sport), reg = regulation(r), extra = r.periods.some((p) => p.kind !== "reg"), base = afterOvertime(r);
  return (<><table className="v-pt"><thead><tr><th scope="col"><span className="sr">Mannschaft</span></th>{r.periods.map((p, i) => <th key={i} scope="col">{p.label}</th>)}<th scope="col">Gesamt</th></tr></thead>
    <tbody>{([0, 1] as const).map((k) => <tr key={k}><td>{names[k]}</td>{r.periods.map((p, i) => <td key={i} className={(k ? p.b : p.a) == null ? "is-open" : ""}>{dash(k ? p.b : p.a)}</td>)}<td className="tot">{fin ? (k ? fin.score.b : fin.score.a) : base ? (k ? base.b : base.a) : "–"}</td></tr>)}</tbody></table>
    {extra && reg && <Src>Nach regulärer Spielzeit {reg.a}:{reg.b}{fin?.suffix ? ` · Endstand ${fin.score.a}:${fin.score.b} ${fin.suffix}` : ""}</Src>}</>);
}
/** Satzmatrix im Tennis. Ein angefangener Satz ist als laufend markiert; bei Aufgabe bleibt das Teilergebnis stehen. */
export function SetMatrix({ r, names }: { r: TennisResult; names: [string, string] }) {
  const won = setsWon(r), END = { aufgabe: "Aufgabe", kampflos: "Kampflos", unterbrochen: "Unterbrochen" } as const;
  return (<><table className="v-pt"><thead><tr><th scope="col"><span className="sr">Spielerin oder Spieler</span></th>{r.sets.map((_, i) => <th key={i} scope="col">Satz {i + 1}</th>)}<th scope="col">Sätze</th></tr></thead>
    <tbody>{([0, 1] as const).map((k) => <tr key={k}><td>{names[k]}{r.retired === (k ? "b" : "a") ? " (Aufgabe)" : ""}</td>{r.sets.map((s, i) => <td key={i} className={setDone(s) ? "" : "cur"}>{k ? s.b : s.a}{s.tb && setDone(s) && (k ? s.b < s.a : s.a < s.b) ? <sup>{s.tb[k]}</sup> : null}</td>)}<td className="tot">{k ? won.b : won.a}</td></tr>)}</tbody></table>
    {r.end && <Src>{END[r.end]}: Das Teilergebnis bleibt stehen. Der angefangene Satz zählt nicht als gewonnen.</Src>}</>);
}
/** Map-Leiste im E-Sport. Eine nicht gespielte Map bleibt offen und zählt für niemanden. */
export function MapBar({ r, names }: { r: SeriesResult; names: [string, string] }) {
  const s = seriesScore(r);
  return (<><div className="v-maps">{r.maps.map((m, i) => <div key={i} className={`v-map${m.state === "live" ? " is-live" : m.state === "offen" ? " is-open" : ""}`}><small>Map {i + 1} · {m.name}</small><b>{m.state === "offen" ? "nicht gespielt" : `${dash(m.a)}:${dash(m.b)}`}</b>{m.state === "live" && <small>läuft</small>}</div>)}</div>
    <Src>Serie {names[0]} {s.a}:{s.b} {names[1]} · Best of {r.bestOf}. Gezählt werden nur beendete Maps.</Src></>);
}
/** Rangliste für Turniere mit vielen Teilnehmern. Fehlende Werte bleiben leer und sind nie null Punkte. */
export function RankTable({ r }: { r: RankResult }) {
  const rows = ranked(r), games = Math.max(0, ...r.rows.map((x) => x.games.length));
  return (<div style={{ overflowX: "auto" }}><table className="v-pt"><thead><tr><th scope="col">Platz</th><th scope="col" style={{ textAlign: "left" }}>Team</th>{Array.from({ length: games }, (_, i) => <th key={i} scope="col">Spiel {i + 1}</th>)}<th scope="col">Siege</th><th scope="col">Elim.</th><th scope="col">Punkte</th></tr></thead>
    <tbody>{rows.map((x) => <tr key={x.name}><td>{x.place ?? "–"}</td><td style={{ textAlign: "left", font: "600 14px/1.2 var(--f-text)" }}>{x.name}</td>{Array.from({ length: games }, (_, i) => <td key={i} className={x.games[i] == null ? "is-open" : ""}>{dash(x.games[i] ?? null)}</td>)}<td>{dash(x.wins)}</td><td>{dash(x.elims)}</td><td className={x.total == null ? "is-open" : "tot"}>{x.total ?? "kein Stand"}</td></tr>)}</tbody></table></div>);
}
export type TlItem = { min: string; side: "a" | "b" | null; kind: string; label: string; player?: string; off?: boolean };
/** Spielverlauf: links die erstgenannte Mannschaft, rechts die zweite, in der Mitte die Minute. */
export function Timeline({ items }: { items: TlItem[] }) {
  if (!items.length) return <div className="mu">Noch keine Ereignisse gemeldet.</div>;
  const cell = (e: TlItem) => <span className="e" style={e.off ? { textDecoration: "line-through", opacity: 0.6 } : undefined}><i className={`k ${e.kind === "gelb" ? "gelb" : e.kind === "rot" || e.kind === "gelbrot" ? "rot" : "tor"}`} aria-hidden="true" />{e.label}{e.player && <small>{e.player}</small>}</span>;
  return <div className="v-tl">{items.map((e, i) => <div key={i} style={{ display: "contents" }}><span className="l">{e.side === "a" ? cell(e) : null}</span><span className="m">{e.min}</span><span>{e.side !== "a" ? cell(e) : null}</span></div>)}</div>;
}
export type StatItem = { label: string; a: string; b: string; av?: number; bv?: number };
/** Statistik beider Seiten. Ein Balken erscheint nur, wenn beide Zahlen vorliegen. */
export function StatBars({ stats }: { stats: StatItem[] }) {
  return <>{stats.map((s) => { const ok = typeof s.av === "number" && typeof s.bv === "number" && s.av + s.bv > 0, t = ok ? s.av! + s.bv! : 1; return (
    <div className="v-stat sp" key={s.label}><span className="lb">{s.label}</span><span className="va">{s.a}</span>{ok ? <span className="tr" aria-hidden="true"><i style={{ width: `${(s.av! / t) * 100}%` }} /><i style={{ width: `${(s.bv! / t) * 100}%` }} /></span> : <span />}<span className="vb">{s.b}</span></div>); })}</>;
}
export const KV = ({ k, v }: { k: string; v: ReactNode }) => <div className="v-kv"><span>{k}</span><b>{v}</b></div>;
/** Offizieller Ausgang eines Kampfs und, falls veröffentlicht, die Wertungszettel je Punktrichter. Für nie ausgetragene Runden gibt es keine Wertung. */
export function FightFacts({ r, names }: { r: FightResult; names: [string, string] }) {
  const out = fightOutcome(r, names[0], names[1]), done = completedRounds(r);
  return (<><KV k="Angesetzt" v={`${r.rounds} Runden`} />{out ? <KV k="Offizieller Ausgang" v={out} /> : r.round ? <KV k="Stand" v={`Runde ${r.round} läuft`} /> : <KV k="Stand" v="Noch nicht begonnen" />}
    <KV k="Vollständig ausgetragene Runden" v={done} />
    {r.official?.map((j) => { const s = cardSum(j.calls); return <KV key={j.judge} k={j.judge} v={`${s.a}:${s.b}`} />; })}
    {!r.official && out && <Src>Offizielle Wertungszettel sind für diesen Kampf nicht veröffentlicht.</Src>}</>);
}
