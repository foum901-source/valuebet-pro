# V6.2: Verbindliche Korrektur

Stand 21.12.2026. Auftrag: Nachricht von Noah vom 20.12.2026, 22:41 Uhr („CLAUDE – VERBINDLICHE KORREKTUR V6.2“, zehn Punkte, Text statt Masterprompt-Datei). Ausgangsstand: Commit 1f62f24.

## Was umgesetzt ist

| Punkt | Umsetzung | Beleg |
|---|---|---|
| 1 iPad-Layout | Keine rechte Detailansicht mehr. Die Übersicht hat die ganze Fläche, breit stehen die Wettbewerbe in zwei (iPad) bis drei (Desktop) Spalten, die Zeilen sind dichter. Ein Tipp auf eine Begegnung öffnet das Match Center. „Parallel verfolgen“ (bis zu vier Live-Events) gibt es nur noch auf ausdrücklichen Wunsch über einen Knopf oben. Ältere Links mit `?e=` führen direkt ins Match Center. Nachrichten öffnen ebenfalls nichts mehr von selbst. | Ablaufprüfungen „V6.2 iPad quer …“: vorher 3 vollständig sichtbare Begegnungen, jetzt 9 (iPad quer, lokale Testdaten) |
| 2 Navigation | Genau neun Bereiche: Heute, Live, Ligen, News, Meine Tipps, Analysen, Community, Creator, Profil. Creator hat eine eigene Adresse (`/creator`, die alte leitet um). Analysen klappt in der Leiste auf, sobald man im Bereich ist, im Menü per Knopf: Spiele, Modellgüte, Wochenrückblick, Modellwerte, Weitere Werkzeuge (neue Sammelseite für Marktquoten, Frag Tipster, Scheine und Vorbereitetes). Auf dem Handy bleiben unten die fünf vereinbarten Ziele, der Rest steht im Menü. | `lib/navtree.ts` (`AREAS`, `SUB`), Tests in `tests/uebersicht-umbau.test.ts` |
| 3 Modellgüte | Große Trefferquote pro Spiel (stimmte der wahrscheinlichste Ausgang?), Anzahl, Zeitraum, Vergleich mit Raten. Diagramm „Erwartet gegen tatsächlich“. Serie und Rekord kompakt. Wettbewerbe ausgeschrieben mit Flagge und Sporticon. Brier-Score, Log Loss, Skill, Kalibrierung mit 95-%-Bereich, Monate und Märkte nur in der aufklappbaren Expertenansicht, jeweils erklärt. | `app/bilanz/page.tsx`, `lib/guete.ts`, `tests/v62-guete.test.ts` |
| 4 Personalisierung | Strikt: Bei einer Auswahl erscheinen Analysen, Modellwerte, Modellgüte, Vorschläge in Meine Tipps und Nachrichten nur aus den eigenen Sportarten, auch wenn dort gerade nichts vorliegt. Stattdessen die nächsten angesetzten Begegnungen (bis vier Tage voraus) und freiwillig „Alle Sportarten anzeigen“. Was jemand selbst gemerkt oder getippt hat, bleibt sichtbar. | Ablaufprüfung „Nur Eishockey gewählt …“ über sieben Seiten (mit Wochenrückblick) |
| 5 Nachrichten | Eigene Redaktion aus Spieldaten: Spielberichte (Endstand, Torfolge, gedrehtes Spiel, Platzverweise, deutlicher Sieg), Tagesrückblicke je Wettbewerb und Tag, Vorschauen (Tabellenplätze, erwartete Tore, wahrscheinlichster Ausgang laut Modell), Auffälliges (torreichstes Spiel). Kein Sprachmodell: Jeder Satz entsteht in getestetem Code und zeigt beim Aufklappen seine Datenpunkte. Ein Test prüft, dass jede Zahl eines Satzes in seinen Belegen steht. Höchstens zehn Meldungen je Wettbewerb. Fremde Meldungen nur noch mit Überschrift, Quelle, Zeitpunkt und Link (kein Kurztext, kein Bild), höchstens zehn je Wettbewerb. kicker ist abgeschaltet. | `lib/redaktion.ts`, `components/Redaktion.tsx`, `tests/v62-redaktion.test.ts` |
| 6 Community | Kommentarfeld direkt unter jedem Spiel (nicht mehr hinter einem Reiter), mit Antworten (eine Ebene) und Reaktionen je Kommentar. Schnelltipp in zwei Berührungen: Tipp-Knopf an der Zeile, Ausgang wählen, gespeichert. Auf der Spielseite steht der Tipp direkt unter dem Kopf (eine Berührung). Glocke, Stern und Tipp bleiben unabhängig. | `components/Social.tsx`, `components/QuickTip.tsx`, Ablaufprüfung „Schnelltipp in zwei Berührungen“ |
| 7 Aktualisierung | Knopf oben rechts auf jeder Seite mit „Vor 3 Minuten aktualisiert“ (statt „Seite erstellt“). Selbsttätig nur bei sichtbarem Tab: alle 2 Minuten, wenn etwas läuft, sonst alle 10 Minuten, höchstens 30-mal pro Stunde und Tab, bei den Marktquoten (250 Abrufe im Monat) und auf Seiten ohne laufende Daten nie, ohne Verbindung ebenfalls nie. Die Live-Stände selbst kommen weiter alle 15 Sekunden. | `lib/refresh.ts`, `components/Refresh.tsx`, `tests/v62-refresh.test.ts` |
| 8 Sportdaten | Neu angebunden, kostenlos und ohne Konto über OpenLigaDB (Lizenz ODbL): DEL und Frauen-Bundesliga, mit richtigem Endstand nach Verlängerung oder Penaltyschießen. UFC, OKTAGON, GMC, Tennis und weitere Basketballligen: keine kostenlose Quelle ohne Konto und mit geklärten Bedingungen gefunden, nichts angebunden (Einzelheiten unten). | `lib/providers/openliga.ts`, `tests/v62-quellen.test.ts` |
| 9 Qualität | Seitensperre ohne Ausnahme für Bild-Endungen (nur noch Zugangsseite, ihre Schnittstelle, die Zeitgeber und echte Dateien ausgenommen). Feste Fehlertexte statt roher Fehlermeldungen in sieben Schnittstellen, Einzelheiten nur im Server-Log. Alle Hauptansichten in sechs Größen aufgenommen, vorher und nachher. | `middleware.ts`, `lib/errors.ts`, Ablaufprüfung „Ohne Freigabe führt jede Adresse …“ |
| 10 Übergabe | Pull Request „ValueBet Review“, nach grünen Prüfungen gemergt und ausgeliefert. | siehe unten |

## Was Noah entscheiden muss

1. **Datenbank für Antworten und Reaktionen auf Kommentare.** Dafür braucht die Datenbank eine Spalte und eine Tabelle (`docs/V62_DATENBANK.sql`, rein ergänzend, nichts wird gelöscht). Bis zu deinem Ja laufen Kommentare wie bisher, und die App sagt, dass Antworten und Reaktionen freigeschaltet werden. Nach dem Einspielen schaltet die App sie von selbst frei.
2. **Kampfsport und Tennis.** Die einzigen gefundenen Quellen brauchen ein Konto (UFCalendar: UFC, PFL, OKTAGON, kostenloser Zugang mit 100 Abrufen im Monat laut Anbieter, Bedingungen ungeprüft) oder sind kostenpflichtig beziehungsweise Abgreifdienste mit ungeklärten Rechten (Tennis). Für GMC wurde nichts gefunden.
3. **kicker.** Abgeschaltet, bis kicker schriftlich zustimmt.

## Wie geprüft wurde

- `npm run typecheck`: ohne Fehler.
- `npm test`: 386 von 386 bestanden.
- `npm run build`: erfolgreich.
- Abläufe im Browser: 117 bestanden, 0 fehlgeschlagen, inklusive drei Minuten ohne Verbindung (`docs/V62_PRUEFUNG.md`).
- Wiederholte Wechsel innerhalb einer Seite, mit auf ein Sechstel gedrosselter Rechenleistung: siehe `docs/V62_PRUEFUNG.md`.
- Vorher-Nachher-Bilder in sechs Größen (390 × 844, 430 × 932, 834 × 1194, 1194 × 834, 1366 × 1024, 1440 × 900): `docs/screenshots/v62/`.
- Unabhängige Prüfung: Opus-Prüfer auf dem echten Diff, kein Befund mit hoher Schwere; alle mittleren und niedrigen Befunde behoben (Liste in `docs/V62_PRUEFUNG.md`).

## Nicht geprüft

- Echte Geräte, Safari, die installierte App.
- Produktion hinter der Gerätefreigabe mit echten Daten. Die Modellgüte, die Redaktion und DEL/Frauen-Bundesliga sind nur mit erfundenen Testdaten im Browser gesehen. DEL und Frauen-Bundesliga sind über WebFetch an der echten Quelle geprüft (Felder, Saison 2026, Ergebnisarten), aber nicht durch die laufende App geladen.
- Antworten und Reaktionen auf Kommentare: ohne die Datenbank-Ergänzung nicht im Zusammenspiel geprüft, nur der Rückfall.
- Die Rechte an ESPN-Spieldaten (inoffizielle Schnittstelle) sind weiterhin ungeklärt; die Redaktion schreibt Sätze aus denselben Fakten, die die App ohnehin zeigt.
