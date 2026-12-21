# Produktentscheidungen (verbindlich, vom Eigentümer Noah am 2026-12-20 festgelegt)

Quelle: Masterprompt des Eigentümers im Chat. Diese Datei ist die dauerhafte Referenz für alle Sitzungen.

| # | Entscheidung | Umsetzung / Grenzen |
|---|---|---|
| 01 | JA – Meine Tipps | Eigener Bereich. Spiel nur durch Glocke hinzufügbar, ohne Tipp. Favoriten, Benachrichtigungen und echte Tipps getrennt speichern. |
| 02 | NEIN – Sportarten dauerhaft ausblenden | Nur temporäre Filter. Geändert am 20.12.2026 durch V6.1, siehe unten. |
| 03 | NEIN – TV und Streaming | Keine Sender, Streaminganbieter oder Direktlinks. |
| 04 | JA – Multiview | iPad und Desktop, bis zu 4 Live-Events, anpassbar, mit Echtzeit-Ständen, Statistiken, Ereignissen. |
| 05 | NEIN – Verzögerte Benachrichtigungen | Keine einstellbare Verzögerung. |
| 06 | JA – Fight Alert | MMA/Boxen: Info, wenn der Kampf vor dem des Favoriten beginnt. Reihenfolge-Änderungen beachten. |
| 07 | JA – Interaktive Scorecards | Runden selbst bewerten, Vergleich mit offiziellen Punktrichtern (wenn Daten da), anonyme Community-Auswertung. |
| 08 | JA – Direktvergleich | Teams/Spieler/Kämpfer, sportartspezifisch, Formkurven, Radar, KI-Erklärung. |
| 09 | JA – Live-Qualifikationsrechner | Dynamische Tabellen und Turnierrechnung nach echten Wettbewerbsregeln. |
| 10 | JA – E-Sport-Patchanalyse | Updates, Balance, Meta und mögliche Auswirkungen erklären. |
| 11 | JA – Personalisierter KI-Sportpodcast | Morgen-Briefing als Audio. Erst kostengünstige Umsetzung prüfen. |
| 12 | JA – KI-Erklärungsstufen | Anfänger/Experte, gleiche Datengrundlage, andere Tiefe. |
| 13 | JA – What-if-Simulator | Eindeutig als hypothetisch kennzeichnen. |
| 14 | JA – Intelligente Analyse-Updates | Auf Wunsch Benachrichtigung bei wesentlichen Änderungen, vorher/nachher vergleichbar. |
| 15 | JA – Creator Video Feed | Vertikaler Feed, folgen, kommentieren, speichern, teilen, Event-Verknüpfung. |
| 16 | JA – Creator Fact Check | Prognosen gegenüberstellen, mit Daten prüfen, Fakt/Meinung/Prognose trennen, Historie. |
| 17 | BEDINGT – Creator-Programm | Technisch vorbereiten, NICHT aktivieren. Kostenpflichtige Kanäle unentschieden. |
| 18 | JA – Private Live-Räume | Einladung, Chat, Umfragen, gemeinsame Tipps. Moderation, Melden, Blockieren, Datenschutz. |
| 19 | JA – Shop-Punkte und Premium | Punkte, Level, Abzeichen, Herausforderungen, Ranglisten. Keine Echtgeld-Auszahlung. Serverseitige Prüfung. |
| 20 | JA – Persönlicher Jahresrückblick | Interaktiv, teilbare Story-Grafiken. |

## Grenzen (gelten immer)
- Keine kostenpflichtigen Dienste buchen, keine öffentliche Freischaltung, keine produktiven Deployments ohne Freigabe des Eigentümers.
- Keine bestehenden Nutzerdaten löschen. Keine erfundenen Daten, APIs oder Veranstaltungen.
- Keine Wettberatung, keine Erfolgsgarantien. Modelle ohne Validierung bleiben gekennzeichnet und aus offiziellen Bilanzen ausgeschlossen.
- Rechtliche Prüfung durch Fachanwalt vor Veröffentlichung/Werbung (Glücksspielrecht, 18+, Werbung, Datenschutz, Nutzerinhalte, Lizenzen z. B. OpenLigaDB/ODbL, Preise, Punkte-Shop).

## Ergänzung V6.1 (von Noah am 2026-12-20 abends festgelegt)
- Persönliche Sportauswahl für die ganze App: eine, mehrere oder alle Sportarten. Überall stehen zuerst nur die eigenen Sportarten, ein Schalter zeigt sofort den Rest, ohne die Auswahl zu ändern. Das ersetzt Entscheidung 02 in diesem Punkt. Es bleibt dabei: Jede Sportart ist mit einem Tipp erreichbar, und was jemand selbst gemerkt hat, bleibt immer sichtbar.
- Die App fragt beim ersten Öffnen einmal nach den Sportarten, überspringbar, vorausgewählt sind alle.
- Nachrichten öffnen zuerst in der App. Quelle und Datenstand sind immer sichtbar.
- Eine fremde Webseite öffnet sich nur nach ausdrücklicher Bestätigung.
- KI-Kurzfassung für Nachrichten gewünscht, aber erst nach Klärung der Rechte. Stand 20.12.2026: nicht geklärt, deshalb nicht gebaut (`docs/V6_STATUS.md`).
- V6.1 geht direkt nach `main`, ein Push nach grünen Prüfungen.

## Ergänzung V6.2 (von Noah am 2026-12-20, 22:41 Uhr festgelegt)
- Keine automatisch geöffnete Detailansicht neben einer Übersicht. Die Übersicht hat die ganze Fläche, das Match Center öffnet erst beim Antippen.
- Genau neun Hauptbereiche: Heute, Live, Ligen, News, Meine Tipps, Analysen, Community, Creator, Profil. Creator ist eigenständig. Analysen hat die Unterpunkte Spiele, Modellgüte, Wochenrückblick, Modellwerte, Weitere Werkzeuge.
- Modellgüte für Laien: eine große Trefferquote mit Anzahl und Zeitraum, Diagramm erwartet gegen tatsächlich, Serie und Rekord; Fachkennzahlen nur aufgeklappt; ausgeschriebene Wettbewerbe mit Flagge und Sporticon.
- Sportauswahl strikt: Keine andere Sportart erscheint automatisch, auch nicht ohne Daten. Stattdessen nächste Begegnungen und freiwillig „Alle Sportarten anzeigen“.
- KI-Kurzfassung vorerst nur auf eigenen und ausdrücklich freigegebenen Daten. Eigene Sportredaktion aus zulässigen strukturierten Daten, jede Aussage belegt, keine fremden Artikel, keine ungeklärten Bild- oder Textrechte, fremde Meldungen nur im erlaubten Umfang, höchstens zehn je Wettbewerb und Tag.
- Kommentarfeld direkt unter jedem Spiel, Antworten, Reaktionen, Tipp in höchstens zwei bewussten Berührungen; Glocke, Favorit und Tipp unabhängig.
- Aktualisieren oben rechts, „Vor 3 Minuten aktualisiert“, selbsttätig je nach Live-Stand, Sichtbarkeit und Kontingent.
- Datenquellen: kostenlose und zulässige Anbieter bevorzugt, keine erfundenen Daten, keine kostenpflichtigen Dienste.
- Übergabe als Pull Request „ValueBet Review“, danach nach grünen Prüfungen mergen und deployen.

