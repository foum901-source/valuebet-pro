import { Top } from "@/components/Ui";
import { PLAN_GATING } from "@/lib/plan";
const FREE = ["Alle Spiele und Wettbewerbe", "Modellwahrscheinlichkeiten mit Alter und Quelle", "Tagesüberblick jeden Tag", "Tippspiel mit Punkten, Level und Serien", "Credits verdienen und einlösen", "Erinnerungs-Glocke per Telegram", "Wochenrückblick und Bilanz"];
const PREM = ["Marktquote zum Vergleich mit dem Modell", "Premium-Analyse: ausführlicher, mit Begründung und Unsicherheit", "Tiefe Statistik pro Spiel", "Frühe Aufstellungs-Hinweise mit Quelle", "Keine Werbung"];
export default function Premium() {
  return (<><Top /><div className="hero"><small>Free und Premium</small><h1>Was du bekommst</h1><p>Free ist komplett nutzbar. Premium bringt mehr Tiefe.</p></div>
    <div className="note" style={{ marginBottom: 12 }}>{PLAN_GATING ? "" : "Vorschau: Aktuell sind noch alle Funktionen für alle freigeschaltet. Preise und Bezahlung gibt es noch nicht."}</div>
    <h2>Free</h2><div className="card"><ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>{FREE.map((x) => <li key={x}>{x}</li>)}</ul></div>
    <h2>Premium</h2><div className="card"><ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>{PREM.map((x) => <li key={x}>{x}</li>)}</ul><div className="mu" style={{ marginTop: 8 }}>Preis: noch offen. Monatlich kündbar, sobald es startet.</div></div>
    <div className="note" style={{ marginTop: 12 }}>Modellwahrscheinlichkeiten sind keine Garantie und keine Wettempfehlung. 18+.</div></>);
}
