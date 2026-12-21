import Link from "@/components/Link";
import { Top } from "@/components/Ui";
import { newsSports } from "@/lib/news";
import { DE_FEEDS, DE_SPORTS } from "@/lib/providers/rss";
import { SPORTS, sportLabel } from "@/lib/sport";
// Die Nachrichtenquellen kommen aus derselben Liste, aus der die App die Meldungen lädt: So nennt diese Seite immer genau die Quellen, die wirklich genutzt werden.
// Seit V6.2 zeigt die App von fremden Quellen nur Überschrift, Quelle und Zeitpunkt (keine Kurztexte, keine Bilder).
const feedRows = [...new Set(DE_FEEDS.map((f) => f.name))].map((n) => { const fs = DE_FEEDS.filter((f) => f.name === n); return [n, `Meldungen aus Deutschland zu ${fs.map((f) => sportLabel(f.sport)).join(", ")}: nur Überschrift, Quelle und Zeitpunkt`] as const; });
const withNews = newsSports(DE_SPORTS), ohne = SPORTS.map((s) => s.key).filter((k) => !withNews.includes(k)).map(sportLabel);
const rows = [
  ["ESPN", "Spielpläne, Live-Stände, Tabellen, Spielverläufe; Meldungen auf Englisch nur mit Überschrift"],
  ["OpenLigaDB", "3. Liga (Daten unter der Lizenz ODbL)"],
  ...feedRows,
  ["Eigene Berechnung", "Wahrscheinlichkeiten aus Tabellenwerten, kein Ersatz für Aufstellungen und Verletzungen"],
  ["Eigene Redaktion", "Spielberichte, Tagesrückblicke, Vorschauen und Auffälligkeiten, automatisch aus den Spieldaten oben geschrieben. Jeder Satz zeigt seine Datenpunkte. Kein Sprachmodell, keine fremden Artikel."],
] as const;
export default function Quellen() {
  return (<><Top refresh="off" /><div className="hero"><small>Transparenz</small><h1>Datenquellen</h1><p>Woher die Zahlen kommen. Jede Zahl in der App zeigt ihr Alter.</p></div>
    {rows.map(([n, d]) => <div className="card" key={n}><b>{n}</b><div className="mu">{d}</div></div>)}
    <div className="note" style={{ marginBottom: 8 }}>Meldungen öffnen zuerst in der App. Von fremden Quellen zeigen wir nur Überschrift, Quelle und Zeitpunkt, höchstens zehn Meldungen je Wettbewerb. Kurztexte und Bilder fremder Quellen zeigen wir nicht. Den ganzen Artikel gibt es nur bei der Quelle, und dorthin geht es erst nach deiner Bestätigung.{ohne.length > 0 && ` Für ${ohne.join(", ")} gibt es noch keine Nachrichtenquelle.`}</div>
    <div className="note">Daten können verzögert oder lückenhaft sein. Verletzungen und Sperren sind nicht angebunden. <Link href="/rechtliches" style={{ fontWeight: 700 }}>Impressum und Rechtliches</Link></div></>);
}
