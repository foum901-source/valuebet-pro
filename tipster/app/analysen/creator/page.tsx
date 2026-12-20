import Link from "@/components/Link";
import { SIcon } from "@/components/SportIcon";
import { Top } from "@/components/Ui";
import AnalyseNav from "@/components/AnalyseNav";
import { buildDemo } from "@/lib/demo";
import { evaluateThesis, verdictLabel } from "@/lib/thesis";
export const dynamic = "force-dynamic";
/** Creator: Das Programm ist noch nicht gestartet. Zu sehen ist, wie Thesen geprüft werden, an erfundenen Beispielen aus dem Demo-Sportabend. */
export default function Creator() {
  const d = buildDemo(new Date()), fb = d.details["demo:fb1"], start = d.events.find((e) => e.id === "demo:fb1")!.kickoff;
  return (<><Top /><AnalyseNav cur="creator" />
    <div className="hero"><small>Creator</small><h1>Thesen, die sich prüfen lassen</h1><p>Creator schreiben vor Beginn eine These zu einem Event. Nach dem Event wird sie am selben belegten Wert gemessen wie alle anderen. Meinungen bleiben Meinungen.</p></div>
    <div className="v-demo">Demo · Beispieldaten. Das Creator-Programm ist noch nicht gestartet, es gibt keine echten Beiträge.</div>
    <section className="v-box"><h3>So wird ausgewertet</h3>
      {fb.creator!.map(({ thesis, obs, evidence }) => { const v = evaluateThesis(thesis, obs, start); return (<div key={thesis.id} className="v-th"><q>{thesis.text}</q><div className="mu" style={{ margin: "4px 0" }}>{thesis.author}{thesis.period ? ` · ${thesis.period}` : ""}</div>
        <span className={`badge${v.status === "eingetroffen" ? " fl" : ""}`}>{v.status === "eingetroffen" ? <SIcon n="check" size={14} /> : v.status === "nicht_eingetroffen" ? <SIcon n="x" size={14} /> : null}{verdictLabel(v.status)}</span> <span className="mu">{evidence || v.reason}</span></div>); })}
      <div className="v-src">Fehlt der Beleg, bleibt eine These offen. Thesen nach Beginn zählen nicht rückwirkend. Korrekturen erscheinen als neue Fassung mit Grund.</div></section>
    <div className="v-links"><Link href="/demo/e/fb1?tab=creator" className="v-link"><span><b>Im Demo-Spiel ansehen</b><small>Nordstadt gegen Hafenstadt mit Creator-Reiter. Dort lassen sich die Eckendaten entfernen: Die These wechselt dann auf Offen.</small></span></Link>
      <Link href="/funktionen" className="v-link"><span><b>Was als Nächstes kommt</b><small>Bewerbung, Prüfung, Profil und Reichweite für Creator sind geplant, Bezahlkanäle sind nicht entschieden.</small></span></Link></div></>);
}
