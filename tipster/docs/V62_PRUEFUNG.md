# V6.2: Prüfprotokoll

Stand 21.12.2026, lokal auf dem Stand, der als Pull Request „ValueBet Review“ eingereicht wird. Alle Abläufe laufen mit erfundenen Testdaten (`tools/e2e/`), nichts davon berührt echte Quellen oder die echte Datenbank.

## Ergebnisse

| Prüfung | Ergebnis |
|---|---|
| Typprüfung (`npm run typecheck`) | ohne Fehler |
| Komponententests (`npm test`) | 386 von 386 bestanden, 44 Dateien |
| Produktions-Build (`npm run build`) | erfolgreich |
| Abläufe im Browser (`E2E_OFFLINE=1 node tools/e2e/flow.cjs`) | 117 bestanden, 0 fehlgeschlagen, inklusive Offline-Block (drei Minuten ohne Verbindung) |
| Wechsel innerhalb einer Seite, Rechenleistung auf ein Sechstel gedrosselt, je 20-mal | Meldung öffnen 20/20, Sportart in den News 20/20, zurück zur Liste 20/20, anderer Tag 20/20, Reiter einer Liga 20/20 |
| Bildschirmfotos | 108 Aufnahmen nachher (15 Seiten in sechs Größen, dazu dunkel und „nur Eishockey“), 94 vorher; Vergleich in `docs/screenshots/v62/` |
| Unabhängige Prüfung | Opus-Prüfer auf dem echten Diff, nur lesend, Befunde unten |

## V6.2-Abläufe im Einzelnen

- OK   D01 Handy 390×844: vollständige Einträge vor dem Scrollen ≥ 3
- OK   V6.2 iPad quer: keine Detailansicht daneben, Übersicht über die ganze Fläche in mindestens zwei Spalten
- OK   V6.2 iPad quer: deutlich mehr Begegnungen auf dem ersten Bildschirm (vorher 3 vollständig, jetzt mindestens doppelt so viele)
- OK   V6.2 iPad quer: Antippen einer Begegnung öffnet das Match Center
- OK   V6.2 Ältere Links mit geöffnetem Event führen direkt ins Match Center
- OK   V6.2 Live auf dem iPad: keine Detailansicht, solange niemand „Parallel verfolgen“ wählt
- OK   Offline: kein Absturz, Filter bleiben bedienbar, laufende Spiele tragen nach drei Minuten „verzögert“
- OK   V6.2 Schnelltipp in zwei Berührungen gespeichert, Dialog schließt sich
- OK   V6.2 Eigene Redaktion bei nur Eishockey: nur Eishockey, kein Fußball
- OK   V6.2 Ohne Freigabe führt jede Adresse außer echten Dateien zur Zugangsseite, auch mit Bild-Endung
- OK   V6.2 iPad quer: Nachrichten öffnen nichts von selbst, die Übersicht hat die ganze Breite
- OK   V6.2 Genau neun Hauptbereiche in der vereinbarten Reihenfolge
- OK   V6.2 Analysen klappt in der Leiste seine fünf Unterpunkte auf, Modellgüte ist markiert
- OK   V6.2 Modellgüte: große Trefferquote mit Anzahl und Zeitraum, Fachbegriffe nur aufgeklappt
- OK   V6.2 Modellgüte: Wettbewerbe ausgeschrieben mit Flagge statt Kürzel
- OK   V6.2 Modellgüte: Diagramm erwartet gegen tatsächlich
- OK   V6.2 Aktualisieren oben rechts mit „aktualisiert“ statt „Seite erstellt“
- OK   V6.2 Creator ist ein eigener Bereich
- OK   V6.2 Alte Creator-Adresse führt zum neuen Bereich
- OK   V6.2 Nur Eishockey gewählt: keine Fußballnachrichten oder Fußballanalysen auf Heute, Analysen, Modellgüte, Wochenrückblick, News, Meine Tipps, Modellw
- OK   V6.2 Ohne Daten in der eigenen Sportart: nächste Begegnungen und freiwillig „Alle Sportarten anzeigen“
- OK   V6.2 Kommentarfeld direkt unter dem Spiel, ohne Reiter

## Befunde der unabhängigen Prüfung und was daraus wurde

Der Prüfer hat keinen Befund mit hoher Schwere gefunden. Mittlere und niedrige Befunde:

| Befund | Erledigt |
|---|---|
| Wochenrückblick beachtete die Sportauswahl nicht | Filter wie bei der Modellgüte, Seite in die Ablaufprüfung „nur Eishockey“ aufgenommen; Tipp-Rangliste bei Sportarten ohne Tippspiel ausgeblendet |
| „Spieltag in Zahlen“ wirkte vollständig, obwohl Spiele noch liefen | Überschrift „Zwischenstand in Zahlen“, Satz nennt offene Spiele und Spiele ohne vollständiges Ergebnis |
| Elfmeterschießen erschien als Unentschieden | Eigene Überschrift ohne behaupteten Sieger, zählt im Rückblick nicht als Unentschieden; Erkennung „AET“, „FT-Pens“, „n. V.“, „SO“ ohne Fehltreffer bei „so“ |
| Torfolge hing an der Reihenfolge der Quelle, Eigentore unklar | Sortierung nach Spielzeit (auch „45+2“), ohne Zeit keine Torfolge; bei Eigentoren keine Aussage zur Wende |
| DEL-Endstand nicht an echten Daten belegt | Echte Antwort (14. Spieltag 2026) per WebFetch gelesen: Felder bestätigt, dabei ein 3. Drittel mit abweichender Kennung gefunden und abgefangen. Gleichstand im Eishockey gilt als unvollständig, kein erfundener Endstand |
| Bildschirmleser las die Zusammenfassung jede Minute vor | Zeitangabe aus dem Live-Bereich genommen |
| Selbsttätige Aktualisierung auf statischen Seiten, Modellgüte teuer | Aus auf 18 Seiten ohne laufende Daten; Modellgüte lädt die Zeilen höchstens alle fünf Minuten (Zwischenspeicher im Server), der Sportfilter läuft danach |
| Reaktionen ohne Prüfung von Sichtbarkeit und Stummschaltung | Geprüft vor dem Speichern |
| Reaktionen konnten bei vielen Kommentaren abgeschnitten werden | Laden in Blöcken und seitenweise |
| Antwort konnte an einem ausgeblendeten Hauptkommentar hängen | Hauptkommentar wird mitgeprüft |
| Doppeltes Senden mit der Eingabetaste | Sperre per Ref |
| Veralteter Hinweis „Meldung mit Bild“, Sortierung | Text korrigiert, vor dem Kürzen nach Zeit sortiert |
| Wortlaut je Sportart | „Toren/Punkten Unterschied“, „Spielbeginn“ außer im Fußball, kein Unentschieden im Eishockey; Eishockey- oder Basketball-Gleichstand ohne Schießen ergibt keinen Bericht |
| Raten-Vergleich galt nicht für Basketball | Vergleichswert aus den Daten (pro Spiel 1 durch Zahl der Ausgänge) |
| Roher Fehlertext bei den Marktquoten, Schwärzung im Log | Fester Text; Log schwärzt auch Bearer-Token und JWT |
| Tests prüften Zahlen nur als Teilzeichenkette, Offline-Prüfung war immer wahr | Ganze Zahlen; Offline-Prüfung verlangt den Aktualisieren-Knopf |

## Bei den Abläufen selbst gefunden

- Selbsttätige Aktualisierung ohne Verbindung ließ die Seite hängen (die Filter waren nach drei Minuten offline nicht mehr da). Jetzt wird ohne Verbindung nicht neu geladen, der Knopf sagt „keine Verbindung“.
- Ladefehler mehrerer Quellen nahmen auf dem Handy drei Zeilen ein. Jetzt eine Zeile, die Liste klappt auf Tipp auf; gleiche Gründe werden zusammengefasst.
- Modellwerte zeigten Ladefehler aus Sportarten außerhalb der Auswahl (zum Beispiel Frauen-Bundesliga bei „nur Eishockey“). Jetzt nur die eigenen.
- Eine Hook-Reihenfolge im Kommentarbereich war nach einer Änderung falsch (der Bereich wäre nicht erschienen); vor der Abgabe behoben, Ablaufprüfung grün.

## Nicht geprüft

Echte Geräte und Safari, Produktion mit echten Daten hinter der Gerätefreigabe, Antworten und Reaktionen mit der Datenbank-Ergänzung (nur der Rückfall ohne sie), DEL und Frauen-Bundesliga durch die laufende App (die Testumgebung erreicht die Quelle nicht; die Felder sind an der echten Antwort geprüft).
