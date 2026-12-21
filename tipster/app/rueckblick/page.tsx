import { Top, Badge } from "@/components/Ui";
import AnalyseNav from "@/components/AnalyseNav";
import { dbReady } from "@/lib/db";
import { loadWeek } from "@/lib/rueckblickdata";
import { loadScored } from "@/lib/ranking";
import { board, tierName, levelOf } from "@/lib/tippspiel";
import { nickMap } from "@/lib/community";
import { MIN_GAMES, type Week } from "@/lib/rueckblick";
import ScopeBar from "@/components/ScopeBar";
import { readMine } from "@/lib/mine";
import { allOn, inMine } from "@/lib/prefs";
import { sportOfSlug } from "@/lib/ev";
const pc = (x: number | null, d = 0) => (x === null ? "–" : `${(x * 100).toFixed(d)} %`);
const de = (s: string) => new Date(s + "T12:00:00Z").toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
export default async function Rueckblick({ searchParams }: { searchParams: Promise<{ alle?: string }> }) {
  let w: Week | null = null, err = "", top: { nick: string; points: number; tier: string }[] = [];
  // Persönliche Sportauswahl (strikt): ohne Schalter nur Vorhersagen der eigenen Sportarten.
  const { mine } = await readMine(), all = allOn(mine, (await searchParams).alle === "1");
  if (!dbReady()) err = "Datenbank nicht verbunden.";
  else try {
    w = await loadWeek((r) => all || inMine(sportOfSlug(r.league), mine));
    const { scored } = await loadScored(), rows = board(scored, "woche").slice(0, 3), total = board(scored, "gesamt"), nicks = await nickMap(rows.map((r) => r.device_id));
    top = rows.map((r) => ({ nick: nicks.get(r.device_id) ?? "Gast", points: r.points, tier: tierName(levelOf(total.find((t) => t.device_id === r.device_id)?.points ?? 0).level) }));
  } catch { err = "Der Rückblick konnte gerade nicht geladen werden."; }
  return (<>
    <Top refresh="off" /><AnalyseNav cur="rueckblick" />
    <div className="hero"><small>Wochenrückblick</small><h1>{w ? `${de(w.from)} bis ${de(w.to)}` : "Die letzte Woche"}</h1><p>Was das Modell richtig und falsch hatte, die größte Überraschung und die besten Tipper.</p></div>
    <ScopeBar mine={mine} all={all} hrefAll="/rueckblick?alle=1" hrefMine="/rueckblick" />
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
    {!all && !inMine("fussball", mine) ? <div className="note">In deinen Sportarten gibt es noch kein Tippspiel, deshalb steht hier keine Rangliste.</div> : top.length ? top.map((t, i) => <div key={t.nick} className="card row"><span><b>{i + 1}.</b> {t.nick} <span className="mu">· {t.tier}</span></span><b>{t.points} Pkt</b></div>) : <div className="note">Noch keine ausgewerteten Tipps in dieser Woche. Tippe bei einem Spiel im Tippspiel mit.</div>}
    <div className="note" style={{ marginTop: 16 }}>Rückblick auf Vorhersagen, keine Wettempfehlung. Nur Spiele, die vor Anpfiff gespeichert und danach ausgewertet wurden.</div>
  </>);
}
