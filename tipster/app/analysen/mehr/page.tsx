import Link from "@/components/Link";
import AnalyseNav from "@/components/AnalyseNav";
import { SIcon, type IconName } from "@/components/SportIcon";
import { Top } from "@/components/Ui";
import { FEATURES } from "@/lib/features";
// Weitere Werkzeuge der Analysen an einem Ort. Was noch nicht gebaut ist, steht ehrlich als vorbereitet da, mit Verweis auf die Funktionsliste.
const TOOLS: { h: string; t: string; d: string; ic: IconName; tag?: string }[] = [
  { h: "/value", t: "Marktquoten im Vergleich", d: "Modellwerte neben den Quoten des Marktes. Nur zur Orientierung, keine Einsatzempfehlung.", ic: "krone", tag: "Premium" },
  { h: "/chat", t: "Frag Tipster", d: "Fragen zu Spielen, Tabellen und Modellwerten. Antworten nennen ihre Quellen.", ic: "kommentar" },
  { h: "/scheine", t: "Meine Scheine", d: "Spiele sammeln und vergleichen. Nur auf diesem Gerät gespeichert.", ic: "tipps" },
  { h: "/demo/kampfabend", t: "Kampfabend (Demo)", d: "Scorecards, Direktvergleich und Fight Alert an erfundenen Beispielen.", ic: "mma", tag: "Demo" },
];
export default function Mehr() {
  const soon = FEATURES.filter((f) => f.status === "vorbereitet" && ["rechner", "what-if", "podcast"].includes(f.id));
  return (<><Top refresh="off" /><AnalyseNav cur="mehr" />
    <div className="hero"><small>Analysen</small><h1>Weitere Werkzeuge</h1><p>Alles, was über die Spielanalyse hinausgeht. Berechnungen kommen aus getestetem Code, nie aus einem Sprachmodell.</p></div>
    <div className="v-links">{TOOLS.map((x) => <Link key={x.h} href={x.h} className="v-link"><SIcon n={x.ic} /><span><b>{x.t}{x.tag && <small className="chip" style={{ marginLeft: 6 }}>{x.tag}</small>}</b><small>{x.d}</small></span></Link>)}</div>
    {soon.length > 0 && <><h2 className="v-h2">Vorbereitet, noch nicht gebaut</h2>
      <div className="v-links">{soon.map((f) => <Link key={f.id} href={`/funktionen/${f.id}`} className="v-link"><SIcon n="info" /><span><b>{f.title}</b><small>{f.text ?? f.stand}</small></span></Link>)}</div></>}
  </>);
}
