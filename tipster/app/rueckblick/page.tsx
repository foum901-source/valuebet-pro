import { Top, Badge } from "@/components/Ui";
import AnalyseNav from "@/components/AnalyseNav";
import { dbReady } from "@/lib/db";
import { loadWeek } from "@/lib/rueckblickdata";
import { loadScored } from "@/lib/ranking";
import { board, tierName, levelOf } from "@/lib/tippspiel";
import { nickMap } from "@/lib/community";
import { MIN_GAMES, type Week } from "@/lib/rueckblick";
export const revalidate = 600;
const pc = (x: number | null, d = 0) => (x === null ? "–" : `${(x * 100).toFixed(d)} %`);
const de = (s: string) => new Date(s + "T12:00:00Z").toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
export default async function Rueckblick() {
  let w: Week | null = null, err = "", top: { nick: string; points: number; tier: string }[] = [];
  if (!dbReady()) err = "Datenbank nicht verbunden.";
  else try {
    w = await loadWeek();
    const { scored } = await loadScored(), rows = board(scored, "woche").slice(0, 3), total = board(scored, "gesamt"), nicks = await nickMap(rows.map((r) => r.device_id));
    top = rows.map((r) => ({ nick: nicks.get(r.device_id) ?? "Gast", points: r.points, tier: tierName(levelOf(total.find((t) => t.device_id === r.device_id)?.points ?? 0).level) }));
  } catch (e) { err = (e as Error).message; }
  return (<>
    <Top /><AnalyseNav cur="rueckblick" />
    <div className="hero"><small>Wochenrückblick</small><h1>{w ? `${de(w.from)} bis ${de(w.to)}` : "Die letzte Woche"}</h1><p>Was das Modell richtig und falsch hatte, die größte Überraschung und die besten Tipper.</p></div>
    {err && <div className="note"><Badge t="NICHT VERFÜGBAR" /> {err}</div>}
    {w && w.n === 0 && <div className="note">In diesem Zeitraum gibt es noch keine ausgewerteten Vorhersagen. Der Rückblick füllt sich, sobald Spiele nach Abpfiff ausgewertet wurden.</div>}
    {w && w.n > 0 && <>
      {!w.ausreichend && <div className="note" style={{ marginBottom: 12 }}><b>Wenig Daten:</b> nur {w.topGames} Spiele mit Ergebnis-Vorhersage (ab {MIN_GAMES} aussagekräftiger). Eine Woche ist ohnehin Zufall, die Bilanz zählt über viele Wochen.</div>}
      <div className="card"><div className="row"><b>Modell diese Woche</b><span className="mu">{w.games} Spiele · {w.n} Vorhersagen</span></div>
        <div className="row"><span className="mu">Wahrscheinlichste Auswahl stimmte</span><b>{w.topHits} von {w.topGames}</b></div>
        <div className="row"><span className="mu">Erwartet / tatsächlich</span><span>{pc(w.erwartet, 1)} / {pc(w.tatsaechlich, 1)}</span></div>
        <div className="row"><span className="mu">Brier-Score (kleiner ist besser)</span><span>{w.brier === null ? "–" : w.brier.toFixed(3)}</span></div></div>
      {w.surprise && <><h2>Überraschung der Woche</h2><div className="card"><b>{w.surprise.home} {w.surprise.score} {w.surprise.away}</b><div className="mu">{w.surprise.league}. Das Modell gab diesem Ausgang ({w.surprise.selection}) nur {pc(w.surprise.prob)}. Auch unwahrscheinliche Ausgänge passieren, das gehört zu Wahrscheinlichkeiten.</div></div></>}
      <a className="more" href="/api/rueckblick-karte" target="_blank" rel="noopener">Teilen-Karte öffnen (Bild zum Speichern)</a></>}
    <h2>Beste Tipper der Woche</h2>
    {top.length ? top.map((t, i) => <div key={t.nick} className="card row"><span><b>{i + 1}.</b> {t.nick} <span className="mu">· {t.tier}</span></span><b>{t.points} Pkt</b></div>) : <div className="note">Noch keine ausgewerteten Tipps in dieser Woche. Tippe bei einem Spiel im Tippspiel mit.</div>}
    <div className="note" style={{ marginTop: 16 }}>Rückblick auf Vorhersagen, keine Wettempfehlung. Nur Spiele, die vor Anpfiff gespeichert und danach ausgewertet wurden.</div>
  </>);
}
