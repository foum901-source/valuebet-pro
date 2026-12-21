import { Top } from "@/components/Ui";
import { PLAN_GATING } from "@/lib/plan";
const FREE = ["Alle Spiele und Wettbewerbe", "Modellwahrscheinlichkeiten mit Alter und Quelle", "Tagesüberblick jeden Tag", "Tippspiel mit Punkten, Level und Serien", "Credits sammeln · Shop in Vorbereitung", "Erinnerungs-Glocke per Telegram", "Wochenrückblick und Bilanz"];
const PREM: [string, "da" | "geplant"][] = [["Marktquote zum Vergleich mit dem Modell", "da"], ["Premium-Analyse: ausführlicher, mit Begründung und Unsicherheit", "geplant"], ["Tiefe Statistik pro Spiel", "geplant"], ["Frühe Aufstellungs-Hinweise mit Quelle", "geplant"], ["Multiview, Direktvergleich, Analyse-Updates und weitere Funktionen", "geplant"]];
export default function Premium() {
  return (<><Top refresh="off" /><div className="hero"><small>Free und Premium</small><h1>Was du bekommst</h1><p>Free ist komplett nutzbar. Premium bringt mehr Tiefe.</p></div>
    <div className="note" style={{ marginBottom: 12 }}>{PLAN_GATING ? "" : "Vorschau auf die geplanten Tarife. Bisher gibt es keine Bezahlschranke. Einige Funktionen sind noch in Arbeit."}</div>
    <h2>Free</h2><div className="card"><ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>{FREE.map((x) => <li key={x}>{x}</li>)}</ul></div>
    <h2>Premium</h2><div className="card"><ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>{PREM.map(([x, st]) => <li key={x}>{x} <span className={st === "da" ? "ptag" : "ptag soon"}>{st === "da" ? "Premium · schon da" : "Premium · geplant"}</span></li>)}</ul><div className="mu" style={{ marginTop: 8 }}>Preis und Laufzeit stehen noch nicht fest.</div></div>
    <div className="note" style={{ marginTop: 12 }}>Modellwahrscheinlichkeiten sind keine Garantie und keine Wettempfehlung. 18+.</div></>);
}
