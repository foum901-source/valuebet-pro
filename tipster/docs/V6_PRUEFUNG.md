# V6.1: Ergebnis der Ablaufprüfungen

Lokal ausgeführt am 20.12.2026 mit `tools/e2e/run.sh` und `E2E_OFFLINE=1 tools/e2e/flow.cjs` (Chrome in Gerätegröße, erfundene Daten, Gastvorschau auf Port 3100, freigegebenes Testgerät auf Port 3101). 100 Prüfungen, alle bestanden: die 42 aus V5 (mit Offline-Fall) und 58 neue. Der Testbrowser hat keinen Weg nach außen, die Testmeldungen zeigen auf reservierte Beispielnamen (`.example`).

Die Zeiten in den Zeilen sind Messwerte dieses einen Laufs auf dem Entwicklungsrechner. Sie sagen nichts über echte Geräte oder die Produktion.

```
OK   D01 Handy 390×844: vollständige Einträge vor dem Scrollen ≥ 3 · 3 Einträge
OK   V01 Sortierung Liga: Median unter 100 ms · Median 36 ms, Maximum 40 ms (5 Messungen)
OK   V01 Sportfilter Fußball: Median unter 100 ms · Median 19 ms, Maximum 29 ms (5 Messungen)
OK   V01 Sortierung springt nach dem Zurückstellen wieder auf Uhrzeit
OK   Sport ohne Datenquelle: nennt die fehlende Abdeckung statt einer leeren Liste
OK   F01 Glocke allein: Eintrag in Meine Tipps mit „Nur Benachrichtigungen“ · FC Mittelberg gegen FC Nordstadt
OK   F01 Hinweis „Auf diesem Gerät“ und „In der App gemerkt“
OK   F01 Eintrag bleibt nach Neuladen
OK   F01 Zähler: Alle 1, Getippt 0, Nur Glocke 1, Favoriten 0 · Alle 1 | Getippt 0 | Nur Glocke 1 | Favoriten 0
OK   F01 Glocke entfernen löscht den Stern nicht · Alle 1 | Getippt 0 | Nur Glocke 0 | Favoriten 1
OK   Leerer Plan zeigt sofort die Auswahl kommender Events · 14 Events zur Auswahl
OK   Gast: keine Abfragen an gesperrte Schnittstellen · Schnittstellen im Gastlauf: GET /api/live 200
OK   Gast: keine 4xx/5xx und keine Seitenfehler
OK   Gast: Werkzeugseite mit Modellquoten bleibt gesperrt · /zugang
OK   Gast: keine Schreibweise des Pfads öffnet die Werkzeugseite
OK   Gast: eigene Tipps sind ohne freigegebenes Gerät nicht abrufbar (401) · 401
OK   Laufendes Spiel: keine neu gerechnete Analyse, sondern der Hinweis · Analyse gibt es nur vor dem Spiel Nach dem Anpfiff rechnet die App nicht neu. Die Tabelle 
OK   Verlegtes Spiel: eigener Block, kein Stand, im Match Center weder „Beendet“ noch Spielverlauf · {"da":true,"block":"Verlegt oder abgesagt1","stand":false}
OK   Freie Startseite ohne Quoten
OK   D01 iPad: Auswahl bleibt über eine Datenaktualisierung erhalten · 63' Live La Liga · Spanien RO Rotenbach 2
OK   D02 iPad quer: Leiste 88 px, Liste höchstens 400 px, Detail daneben · {"rail":88,"list":400,"pane":706}
OK   V03 Tabellenkopf bleibt beim Scrollen sichtbar · vorher 222 px, nach dem Scrollen 0 px
OK   V03 Handy: Platz, Verein, Spiele, Differenz und Punkte bleiben · # Team Sp Diff Pkt
OK   V03 Tipp auf den Verein öffnet das Vereinsprofil · /team/ger.1/108
OK   V04 Vereinsprofil zeigt kommende Spiele mit Glocke · 75 Einträge
OK   V04 Ligaansicht: fortlaufende Liste nach Datum, Abschluss nennt den letzten Termin · 30 Tagesblöcke
OK   V10 Touchziele mindestens 44 × 44 auf 15 Seiten, Handy und iPad quer, einschließlich Umschalter
OK   Null Live-Events: klare Meldung mit nächstem bestätigtem Start
OK   Ein Live-Event: genau eine laufende Zeile mit Drittel · 12:40 2. Drittel NHL · Eishockey ME Mittelberg Eisbären 3 (f
OK   Zurück erhält Sportart, Sortierung und Position · ?s=fussball&g=liga · Position 900 → 900 px
OK   Mehrfaches Antippen: Glocke zweimal ist wieder aus, kein Eintrag bleibt zurück, Sortierung stimmt · {"pressed":"false","sort":"Alle 54|Uhrzeit","track":0}
OK   Spoiler-Schutz: Stände verdeckt, auf Wunsch sichtbar, nach Seitenwechsel wieder verdeckt · blur(8px) → none → blur(8px)
OK   Demo-Hinweis „Demo · Beispieldaten“ bleibt beim Scrollen sichtbar · oben 6 px
OK   Menü: Fokus geht hinein, Escape schließt, Fokus kehrt zum Menüknopf zurück · Menü schließen → zu / Menü öffnen
OK   Reiter: Pfeiltaste wechselt Reiter und Inhalt · Statistik / Statistik / 1
OK   Vier Live-Events parallel, Tauschfrage beim fünften, Auswahl übersteht Neuladen · 4 Felder, Adresse e=bel.1%3A2026122011&mv=bel.1%3A20261220…
OK   Langsame Verbindung, drei schnelle Wechsel: Kopf sofort, am Ende zeigt das Detail die letzte Auswahl · {"ok":true,"id":"ger.1:2026122011","want":"ger.1:2026122011","e":"ger.1:2026122011"}
OK   Offline: kein Absturz, Filter bleiben bedienbar, laufende Spiele tragen nach drei Minuten „verzögert“ · {"stale":26,"live":26,"txt":"63' verzögert","head":true}
OK   Tipp wird nur angeboten, wo er angenommen wird (nicht bei Eishockey und Basketball) · 6 Einträge, davon 2 NHL/NBA ohne Tipp-Knopf, 1 mit Tipp-Knopf
OK   Testgerät: eigene Tipps abrufbar, der abgegebene Tipp steht darin · 200, 1 Tipp(s)
OK   Testgerät: Glocke meldet die Erinnerung am Server an · POST /api/glocke 200, GET /api/glocke 200, POST /api/glocke 200, GET /api/glocke 200, POST /api/glocke 200, GET /api/glocke 200, POST /api/glocke 200, GET /api/glocke 200, POST /api/glocke 200, GET /api/glocke 200, POST /api/glocke 200, GET /api/glocke 200
OK   Testgerät: Tipp wird gespeichert und steht mit Glocke im Plan · GET /api/tipp 200, POST /api/tipp 200
OK   R13 Erstes Öffnen: Abfrage der Sportarten erscheint, vorausgewählt ist „Alle Sportarten“
OK   R13 Der Fokus liegt im Dialog
OK   R13 Ein Tipp wählt eine Sportart, ein zweiter fügt eine hinzu · fussball,eishockey
OK   R13 Die Auswahl steht nur auf dem Gerät (Cookie tp_sports) · fussball.eishockey
OK   R13 Heute: Sportleiste zeigt „Meine“, „Alle“ und nur die eigenen Sportarten · Auswahl|Meine|Alle|Fußball|Eishockey
OK   R13 Heute: Liste enthält nur Events der eigenen Sportarten · eishockey,fussball
OK   R13 Schalter „Alle“ zeigt sofort alle Sportarten, ändert die Auswahl nicht und steht in der Adresse · 10 Einträge, /?alle=1
OK   R13 Der Schalter bleibt nach dem Neuladen
OK   R13 „Meine“ zeigt wieder die eigenen Sportarten, dazu das selbst Gemerkte aus einer anderen · 1 gemerktes Basketballspiel
OK   R13 Favoriten gelten über alle Sportarten · basketball
OK   R13 Ohne Merker steht das Spiel der anderen Sportart nicht mehr in „Meine“ · eishockey,fussball
OK   R13 Direktlink auf eine nicht gewählte Sportart funktioniert (jede Sportart bleibt erreichbar)
OK   R13 Live folgt der Auswahl · eishockey,fussball
OK   R13 Ligen: nur die eigenen Sportarten, dazu der Weg zu allen
OK   R13 Ligen mit Schalter: alle Sportarten
OK   R13 Nachrichten: Sportleiste mit den eigenen Sportarten und dem Schalter · Auswahl|Fußball|Eishockey|Alle
OK   R13 Nachrichten Eishockey: eigene Meldungen mit benannter Quelle
OK   R09 Eine Meldung öffnet in der App (Adresse der App, kein neues Fenster) · /nachrichten?s=fussball&m=zibowzwurm9q
OK   R09 Die Leseansicht zeigt Quelle, Zeitpunkt und Datenstand
OK   R09 Schmal ersetzt die Meldung die Liste, „Alle Meldungen“ führt zurück
OK   R09 „Ganzen Artikel lesen“ öffnet zuerst die Bestätigung und nennt das Ziel
OK   R09 „In der App bleiben“ öffnet nichts
OK   R09 Escape schließt die Bestätigung, ohne etwas zu öffnen
OK   R09 Erst „Seite öffnen“ öffnet die fremde Seite, und zwar in einem neuen Fenster · https://www.quelle-zwei.example/test/0
OK   R09 Das neue Fenster hat keinen Zugriff auf die App
OK   R09 „Alle Meldungen“ zeigt wieder die Liste · /nachrichten?s=fussball
OK   R09 Meldungen in Heute führen in die App und nennen den Abruf · /nachrichten?s=fussball&m=20zet021poo1
OK   R09 Keine Seite der App enthält einen direkten Link auf eine fremde Webseite · 16 Seiten geprüft
OK   R13 „Auswahl“ öffnet die eigene Auswahl zum Ändern
OK   R13 Nur eine Sportart: zwei Tipps genügen, die Ansicht wechselt sofort · Auswahl|Meine|Alle · basketball
OK   R13 Das Menü nennt die Auswahl
OK   R13 Aus dem Menü öffnet sich die Auswahl, das Menü schließt
OK   R13 Abbrechen (Escape) ändert nichts
OK   R13 Nachrichten nur Basketball: Sportleiste und Reiter des eigenen Sports · Auswahl|Basketball|Alle
OK   R13 Nachrichten ohne Quelle für die eigene Sportart: ehrlicher Hinweis und Weg zu allen
OK   R13 Nur eine Sportart ohne Datenquelle: Hinweis, Demo und Weg zu allen statt einer leeren Seite
OK   R13 Profil: zurück auf alle Sportarten · Auswahl|Alle|Fußball|Eishockey|Basketball|MMA|Boxen|Tennis|E-Sport
OK   R13 Suche ohne Treffer in den eigenen Sportarten bietet die Suche in allen an · In allen Sportarten suchen (3 Treffer)
OK   R13 Ein Tipp sucht in allen Sportarten weiter · /?alle=1&q=Basketball
OK   V6.1 Gäste speichern die Auswahl nur im Browser und rufen dafür keine Schnittstelle auf · GET /api/live
OK   V6.1 Handy-Abläufe: keine 4xx/5xx und keine Seitenfehler
OK   R13 Ein Tipp neben den Dialog schließt ihn nur, gemerkt wird nichts, beim nächsten Öffnen kommt die Abfrage wieder
OK   R13 „Überspringen“ merkt „alle“ und fragt nicht erneut
OK   R13 Auf der Zugangsseite erscheint keine Abfrage · http://localhost:3101/zugang
OK   Wechsel innerhalb einer Seite kommen jedes Mal an (wiederkehrendes Gerät, 40 Wechsel, je höchstens 2,5 s) · 40 von 40, Median 119 ms, längster 320 ms
OK   Wechsel zwischen Bereichen: kein Platzhalter und kein leerer Zustand dazwischen (beobachtet) · /profil
OK   Rückmeldung am angetippten Eintrag: sofort hervorgehoben, Balken nach 150 ms, Ansage „Lädt“ in der festen Region, danach alles weg · {"url":"/","bar":true,"said":"Lädt","name":"Profil","tapped":"rgb(180, 7, 86)","old":"rgb(32, 21, 47)","aktiv":"rgb(180, 7, 86)","ruhig":"rgb(32, 21, 47)"}
OK   R13 Ohne Freigabe: auf ungeprüften Adressen weder Abfrage noch Navigation · 8 Adressen ohne Prüfung, 11 mit Umleitung zur Zugangsseite
OK   Die Regel der App für „Prüfung gelaufen“ ist nie großzügiger als der Server · 19 Adressen verglichen
OK   R13 Testgerät: Der Server speichert die Auswahl als Cookie für ein Jahr · Antwort 200, fussball, gültig 365 Tage
OK   R13 Testgerät: Nach dem Neuladen keine erneute Abfrage, die Auswahl gilt · fussball
OK   R13 Schnittstelle der Auswahl: fremde oder fehlende Herkunft 403, falscher Typ 400, Unbekanntes wird zu „alle“ · 403, 403, 400, 200 alle
OK   R13 Schnittstelle der Auswahl: ohne freigegebenes Gerät 401 · 401
OK   R09 iPad quer: Liste links, geöffnete Meldung rechts (zuerst der Aufmacher) · Aufstellung: Mittelberg ohne Kapitän geg | Aufstellung: Mittelberg ohne Kapitän geg
OK   R09 iPad quer: Ein Tipp auf eine Meldung öffnet sie rechts, die Liste bleibt stehen · Seestadt verlängert mit Trainer bis 2029
OK   R13 iPad quer: Sportleiste und Liste folgen der Auswahl
OK   R13 Direktlink auf ein Event außerhalb der Auswahl: Liste zeigt alle, das Event ist links markiert und rechts geöffnet · nba:2026122019
OK   R13 Ältere Adresse eines Wettbewerbs außerhalb der Auswahl: Sportleiste zeigt die gezeigte Sportart als gewählt · Auswahl|Fußball|Eishockey|Basketball|Nur meine
```
