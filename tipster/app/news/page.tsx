import Link from "@/components/Link";
import { Top } from "@/components/Ui";
import { newsSports } from "@/lib/news";
import { DE_FEEDS, DE_SPORTS } from "@/lib/providers/rss";
import { SPORTS, sportLabel } from "@/lib/sport";
// Die Nachrichtenquellen kommen aus derselben Liste, aus der die App die Meldungen lädt: So nennt diese Seite immer genau die Quellen, die wirklich genutzt werden.
// Ein Bild zeigt die App nur bei Quellen, für die Bildadressen hinterlegt sind (imageHosts); auch das kommt deshalb aus dieser Liste.
const feedRows = [...new Set(DE_FEEDS.map((f) => f.name))].map((n) => { const fs = DE_FEEDS.filter((f) => f.name === n); return [n, `Meldungen aus Deutschland zu ${fs.map((f) => sportLabel(f.sport)).join(", ")}: Überschrift und Kurztext aus dem Feed${fs.some((f) => f.imageHosts.length > 0) ? ", dazu das Bild der Quelle" : ", ohne Bild"}`] as const; });
const withNews = newsSports(DE_SPORTS), ohne = SPORTS.map((s) => s.key).filter((k) => !withNews.includes(k)).map(sportLabel);
const rows = [
  ["ESPN", "Spielpläne, Live-Stände, Tabellen, Meldungen auf Englisch"],
  ["OpenLigaDB", "3. Liga (Daten unter der Lizenz ODbL)"],
  ...feedRows,
  ["Eigene Berechnung", "Wahrscheinlichkeiten aus Tabellenwerten, kein Ersatz für Aufstellungen und Verletzungen"],
] as const;
export default function Quellen() {
  return (<><Top /><div className="hero"><small>Transparenz</small><h1>Datenquellen</h1><p>Woher die Zahlen kommen. Jede Zahl in der App zeigt ihr Alter.</p></div>
    {rows.map(([n, d]) => <div className="card" key={n}><b>{n}</b><div className="mu">{d}</div></div>)}
    <div className="note" style={{ marginBottom: 8 }}>Meldungen öffnen zuerst in der App. Wir entfernen Formatierung, kürzen lange Überschriften und Kurztexte und lassen sehr kurze oder doppelte Kurztexte weg. Sonst ändern wir nichts und schreiben nichts dazu. Den ganzen Artikel gibt es nur bei der Quelle, und dorthin geht es erst nach deiner Bestätigung.{ohne.length > 0 && ` Für ${ohne.join(", ")} gibt es noch keine Nachrichtenquelle.`}</div>
    <div className="note">Daten können verzögert oder lückenhaft sein. Verletzungen und Sperren sind nicht angebunden. <Link href="/rechtliches" style={{ fontWeight: 700 }}>Impressum und Rechtliches</Link></div></>);
}
