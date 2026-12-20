import Link from "next/link";
import { Top } from "@/components/Ui";
const rows = [
  ["ESPN", "Spielpläne, Live-Stände, Tabellen, Nachrichten"],
  ["OpenLigaDB", "3. Liga (Daten unter der Lizenz ODbL)"],
  ["Eigene Berechnung", "Wahrscheinlichkeiten aus Tabellenwerten, kein Ersatz für Aufstellungen und Verletzungen"],
] as const;
export default function Quellen() {
  return (<><Top /><div className="hero"><small>Transparenz</small><h1>Datenquellen</h1><p>Woher die Zahlen kommen. Jede Zahl in der App zeigt ihr Alter.</p></div>
    {rows.map(([n, d]) => <div className="card" key={n}><b>{n}</b><div className="mu">{d}</div></div>)}
    <div className="note">Daten können verzögert oder lückenhaft sein. Verletzungen und Sperren sind nicht angebunden. <Link href="/rechtliches" style={{ fontWeight: 700 }}>Impressum und Rechtliches</Link></div></>);
}
