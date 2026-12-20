# Umsetzungsstand (Branch `redesign`, Stand 2026-12-20)
Erledigt und geprüft (Typecheck, Tests, Build, Screenshots mit Demo-Daten):
- Öffentliche Vorschau: Schalter, Allowlist, Gast-Erkennung, Gast-Hinweis statt Chat/Kommentare/Abstimmung/Tippspiel/Glocke/Umfrage/Teilen-Karte.
- Designsystem 2 (Farben, Serif-Überschriften, flache Karten), neue Navigation (5 Punkte), Seiten Live/Meine Tipps/Entdecken/Profil, 404-Seite, iPad zweispaltig, Desktop mit Seitenleiste.
Nur vorbereitet / offen: alles aus Entscheidungen 01, 04 bis 20 (nicht gebaut), Meine Tipps nur als Hülle (Merkliste, Scheine), Glocke pro Team, Fotografie, Mehrsprachigkeit, Push.
Nicht verifiziert: echtes Gerät, echte Live-Daten (Screenshots nutzen erfundene Demo-Daten), Gast-Test mit echter Datenbank.
Die Seiten sind jetzt alle dynamisch gerendert (Kostenwirkung bei vielen Besuchern noch nicht gemessen).

## Design 3 und Umbau (Stand 2026-12-20, Branch main-tipster)
Gebaut (Typecheck, 203 Tests, Build grün; Screenshots nur mit erfundenen Demo-Daten):
- Hell = weiß mit schwarzer Schrift (Standard), Dunkel = schwarz mit weißer Schrift; Knöpfe mit Kante und Schatten (leichte Tiefe).
- Seitenleiste mit 10 Hauptkategorien und aufklappbaren Unterpunkten (Ligen direkt darin); auf dem Handy Schublade plus Schnellleiste. Zurück-Knopf auf allen Unterseiten.
- Live: eigene Seite, frische Abfrage der laufenden Kandidaten (gestern + heute), kein Umweg mehr über die Tagesliste.
- Tabellen: Reiter „Tabelle“ pro Liga (ESPN/OpenLigaDB); ohne Daten ehrlicher Hinweis statt leerer Fläche.
- Zeitgruppen ohne Trennlinien. Entdecken groß, Nachrichten mit ESPN-Titelbild und ESPN-Kurztext (englisch, Quelle genannt), Datenquellen minimal, „Bald dabei“ neu geordnet.
- Host-Schalter „Ansicht als Free/Premium“ (nur aktive Admin-Geräte, Cookie tp_view). Sperrt bisher NUR die Marktquoten-Seiten.
- Marke zentral in lib/brand.ts (Umbenennung = eine Zeile).
Bewusst nicht gebaut: KI-Zusammenfassung fremder News (Urheberrecht, Freigabe durch Noah nötig); echte Liga-Logos (keine geprüfte Lizenzquelle, Flaggen statt dessen).
Nicht verifiziert: echte ESPN-Live-/Tabellenstruktur (Shell erreicht ESPN nicht), echtes Gerät, Free-Ansicht für weitere Premium-Funktionen.
