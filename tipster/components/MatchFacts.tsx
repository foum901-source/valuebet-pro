import Age from "@/components/Age";
import NoteBox from "@/components/NoteBox";
import { Badge, pct } from "@/components/Ui";
import type { Match } from "@/lib/data";
import { standings, scheduleStamped, type Standing } from "@/lib/providers/espn";
import { formOf, h2hOf, strength, totalGoalDist, toShortCode, type Game } from "@/lib/formh2h";
import { scoreMatrix } from "@/lib/engine/poisson";
const COL = { S: "var(--good)", U: "var(--warn)", N: "var(--bad)" } as const;
const de = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", timeZone: "Europe/Berlin" });
const Bar = ({ k, v, max = 1, right }: { k: string; v: number; max?: number; right?: string }) => <div className="pr"><span>{k}</span><div className="bar"><i style={{ width: `${Math.max(0, Math.min(1, v / max)) * 100}%` }} /></div><b>{right ?? pct(v)}</b></div>;
/** Zusatzwerte zur Spielseite. Jeder Block meldet ehrlich, wenn seine Quelle nichts liefert. */
export default async function MatchFacts({ m, part }: { m: Match; part: "form" | "modell" | "notiz" }) {
  const [slug] = m.id.split(":");
  let st: Standing[] = [], stErr = "";
  try { st = await standings(slug); } catch (e) { stErr = (e as Error).message; }
  const h = st.find((x) => x.team === m.home), a = st.find((x) => x.team === m.away);
  const avg = st.length ? st.reduce((s, x) => s + x.gf, 0) / st.reduce((s, x) => s + x.gp, 0) : 0;
  let gh: Game[] = [], ga: Game[] = [], at = "", scErr = "";
  if (h?.id && a?.id) { try { const [r1, r2] = await Promise.all([scheduleStamped(slug, h.id), scheduleStamped(slug, a.id)]); gh = r1.games; ga = r2.games; at = r1.fetchedAt < r2.fetchedAt ? r1.fetchedAt : r2.fetchedAt; } catch (e) { scErr = (e as Error).message; } }
  const fh = h?.id ? formOf(gh, h.id) : [], fa = a?.id ? formOf(ga, a.id) : [], hh = h?.id && a?.id ? h2hOf(gh, h.id, a.id) : null;
  const sh = h ? strength(h, avg) : null, sa = a ? strength(a, avg) : null, md = m.model, code = toShortCode(m.id);
  const Form = ({ name, f }: { name: string; f: typeof fh }) => <div className="row" style={{ alignItems: "center" }}><span>{name}</span>{f.length ? <span className="chips">{f.map((x, i) => <span key={i} className="chip" title={`${de(x.date)} ${x.home ? "heim" : "auswärts"} gegen ${x.opp}, ${x.score}`} style={{ color: COL[x.res], borderColor: COL[x.res], fontWeight: 700 }}>{x.res}</span>)}</span> : <span className="mu">keine Daten</span>}</div>;
  const nd = (why: string) => <div className="note"><Badge t="NICHT VERFÜGBAR" /> {why}</div>;
  return (<>{part === "form" && <>
    <h2>Tabelle</h2>
    {h && a && h.rank && a.rank && h.pts !== undefined && a.pts !== undefined
      ? <div className="card">{[[m.home, h], [m.away, a]].map(([n, t]) => { const x = t as Standing; return <div key={n as string} className="row"><span>Platz {x.rank} · {n as string}</span><b>{x.pts} Pkt <span className="mu">· {x.w}S {x.d}U {x.l}N · {x.gf - x.ga >= 0 ? "+" : ""}{x.gf - x.ga} Tore</span></b></div>; })}
        <div className="mu" style={{ marginTop: 6 }}>Quelle: ESPN-Tabelle aus dem Zwischenspeicher, stündlich erneuert. Stand nach {Math.min(h.gp, a.gp)}–{Math.max(h.gp, a.gp)} Spielen.</div></div>
      : nd(stErr ? `Tabelle nicht erreichbar (${stErr}).` : "Für diesen Wettbewerb gibt es keine passende Tabelle (zum Beispiel Pokal).")}
    <h2>Formkurve</h2>
    {h?.id && a?.id && !scErr ? <div className="card"><Form name={m.home} f={fh} /><Form name={m.away} f={fa} />
      <div className="mu" style={{ marginTop: 6 }}>Letzte 5 beendete Spiele im Spielplan dieser Saison, ältestes links. S Sieg, U Unentschieden, N Niederlage. Nur Spiele, die der ESPN-Spielplan dieses Wettbewerbs enthält. {at && <Age iso={at} label="Spielplan geladen" maxMinutes={120} />}</div></div>
      : nd(scErr ? `Spielplan nicht erreichbar (${scErr}).` : "Ohne Tabelleneintrag keine Zuordnung der Mannschaften.")}
    <h2>Direktvergleich</h2>
    {hh ? (hh.games.length ? <div className="card">{hh.games.map((g) => <div key={g.id} className="row"><span className="mu">{de(g.date)}</span><span>{g.home} <b>{g.hs}:{g.as}</b> {g.away}</span></div>)}
      <div className="mu" style={{ marginTop: 6 }}>{m.home} {hh.a} Siege · {hh.d} Unentschieden · {m.away} {hh.b} Siege. Nur Duelle aus dem Spielplan dieser Saison, ältere Begegnungen fehlen.</div></div>
      : <div className="note">In dieser Saison gab es im Spielplan noch kein beendetes Duell der beiden. Ältere Begegnungen liefert diese Quelle nicht.</div>)
      : nd("Ohne Tabelleneintrag keine Zuordnung der Mannschaften.")}
    <h2>Stärkevergleich</h2>
    {sh && sa ? <div className="card"><div className="mu">Tore pro Spiel im Vergleich zum Ligaschnitt ({avg.toFixed(2)} je Team und Spiel). Gesamtwerte der Saison, nicht in Heim und Auswärts getrennt.</div>
      <h3>Angriff</h3><Bar k={m.home} v={sh.gfpg} max={Math.max(sh.gfpg, sa.gfpg, avg) * 1.1} right={`${sh.gfpg.toFixed(2)} Tore`} /><Bar k={m.away} v={sa.gfpg} max={Math.max(sh.gfpg, sa.gfpg, avg) * 1.1} right={`${sa.gfpg.toFixed(2)} Tore`} />
      <h3>Abwehr (Gegentore, weniger ist besser)</h3><Bar k={m.home} v={sh.gapg} max={Math.max(sh.gapg, sa.gapg, avg) * 1.1} right={`${sh.gapg.toFixed(2)} Tore`} /><Bar k={m.away} v={sa.gapg} max={Math.max(sh.gapg, sa.gapg, avg) * 1.1} right={`${sa.gapg.toFixed(2)} Tore`} /></div>
      : nd("Keine Tabellenwerte für beide Mannschaften.")}
    </>}{part === "modell" && <>{md && <><h2>Torverteilung</h2><div className="card">{(() => { const d = totalGoalDist(scoreMatrix(md.lh, md.la)); return d.map((p, i) => <Bar key={i} k={i === 4 ? "4 oder mehr Tore" : `${i} ${i === 1 ? "Tor" : "Tore"}`} v={p} max={Math.max(...d) * 1.1} />); })()}
      <div className="mu" style={{ marginTop: 6 }}><Badge t="BERECHNET" /> Gesamttore im Spiel, aus demselben Poisson-Modell wie oben.</div></div>
      <h2>Wie sicher ist das Modell?</h2><div className="note">Datenqualität <b>{md.quality}</b>: Grundlage sind höchstens {md.sample} gespielte Spiele pro Mannschaft. Das Modell kennt nur Tabellentore. Aufstellung, Verletzungen, Wetter und Marktquoten fließen nicht ein. Es sind Wahrscheinlichkeiten, keine Vorhersagen: Auch ein Ergebnis mit 60 % tritt in 4 von 10 Fällen nicht ein. Wie gut es bisher wirklich lag, zeigt die Bilanz.</div></>}
    </>}{part === "notiz" && <><h2>Meine Notiz</h2><NoteBox id={m.id} />
    {code && <div className="mu" style={{ marginTop: 10 }}>Kurzcode zum Teilen: <b>{code}</b> · Link: /k/{code}</div>}</>}
  </>);
}
