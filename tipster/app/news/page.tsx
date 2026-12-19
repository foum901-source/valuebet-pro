import { Top, Badge } from "@/components/Ui";
const rows = [
  ["ESPN Spielplan, Live-Stände, Tabellen", "Code fertig, live ungetestet", "Spiele, Stände, Tabellenwerte"],
  ["Mathematische Engine (Poisson, Quoten, Bankroll)", "Fertig und getestet (15 Tests)", "Berechnungen"],
  ["Quoten (The Odds API)", "Nicht angebunden", "Kontingent ca. 500 pro Monat, manuelle Eingabe folgt"],
  ["3. Liga (OpenLigaDB, Daten unter ODbL)", "Angebunden, Struktur am 19.12.2026 geprüft, Live-Abruf ungetestet", "Spiele, Ergebnisse, Tabelle; Live-Stand nur grob (Anpfiff vorbei, nicht beendet). Lizenz für kommerzielle Nutzung ungeprüft"],
  ["News (ESPN, nur Überschrift, Zeit, Link)", "Angebunden, Struktur live geprüft", "Eigener Tab \"News\""],
  ["Aufstellungen (ESPN)", "Angebunden, Struktur ungeprüft", "Erscheint erst, wenn die Quelle die Startelf liefert; sonst ehrlicher Hinweis"],
  ["KI (Gemini, OpenAI)", "Noch offen", "API-Schlüssel erforderlich"],
] as const;
export default function Quellen() {
  return (<><Top /><h2 style={{ marginTop: 0 }}>Datenquellen &amp; Status</h2>
    {rows.map(([n, s, d]) => <div className="card" key={n}><b>{n}</b><div className="mu">{s}</div><div className="mu">{d}</div></div>)}
    <div className="note">Verletzungen und Sperren sind noch nicht angebunden.</div></>);
}
