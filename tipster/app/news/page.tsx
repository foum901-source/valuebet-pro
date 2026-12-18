import { Top, Badge } from "@/components/Ui";
const rows = [
  ["ESPN Spielplan, Live-Stände, Tabellen", "Code fertig, live ungetestet", "Spiele, Stände, Tabellenwerte"],
  ["Mathematische Engine (Poisson, Quoten, Bankroll)", "Fertig und getestet (15 Tests)", "Berechnungen"],
  ["Quoten (The Odds API)", "Nicht angebunden", "Kontingent ca. 500 pro Monat, manuelle Eingabe folgt"],
  ["News (kicker, SPORT1, BBC, Sky)", "Noch offen", "Bestehender Code im alten Projekt vorhanden"],
  ["KI (Gemini, OpenAI)", "Noch offen", "API-Schlüssel erforderlich"],
] as const;
export default function Quellen() {
  return (<><Top /><h2 style={{ marginTop: 0 }}>Datenquellen &amp; Status</h2>
    {rows.map(([n, s, d]) => <div className="card" key={n}><b>{n}</b><div className="mu">{s}</div><div className="mu">{d}</div></div>)}
    <div className="note"><Badge t="NICHT VERFÜGBAR" /> Es werden keine Nachrichten angezeigt, solange keine echte Quelle angebunden ist.</div></>);
}
