# V5: Ergebnis der Ablaufprüfungen

Lokal ausgeführt am 20.12.2026 mit `tools/e2e/run.sh` und `tools/e2e/flow.cjs` (Chrome in Gerätegröße, erfundene Daten, Gastvorschau auf Port 3100, freigegebenes Testgerät auf Port 3101). 41 Prüfungen im normalen Lauf, alle bestanden. Die Offline-Prüfung lief einmal gesondert mit `E2E_OFFLINE=1` und ist die letzte Zeile.

```
OK   D01 Handy 390×844: vollständige Einträge vor dem Scrollen ≥ 3 · 3 Einträge
OK   V01 Sortierung Liga: Median unter 100 ms · Median 36 ms, Maximum 49 ms (5 Messungen)
OK   V01 Sportfilter Fußball: Median unter 100 ms · Median 24 ms, Maximum 26 ms (5 Messungen)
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
OK   Tipp wird nur angeboten, wo er angenommen wird (nicht bei Eishockey und Basketball) · 6 Einträge, davon 2 NHL/NBA ohne Tipp-Knopf, 1 mit Tipp-Knopf
OK   Testgerät: eigene Tipps abrufbar, der abgegebene Tipp steht darin · 200, 1 Tipp(s)
OK   Testgerät: Glocke meldet die Erinnerung am Server an · POST /api/glocke 200, GET /api/glocke 200, POST /api/glocke 200, GET /api/glocke 200, POST /api/glocke 200, GET /api/glocke 200, POST /api/glocke 200, GET /api/glocke 200, POST /api/glocke 200, GET /api/glocke 200, POST /api/glocke 200, GET /api/glocke 200
OK   Testgerät: Tipp wird gespeichert und steht mit Glocke im Plan · GET /api/tipp 200, POST /api/tipp 200
OK   Offline: kein Absturz, Filter bleiben bedienbar, laufende Spiele tragen nach drei Minuten „verzögert“ · {"stale":26,"live":26,"txt":"63' verzögert","head":true}
```

Dazu im selben Stand: `npm run typecheck` ohne Fehler, `npm test` mit 308 von 308 Tests in 35 Dateien, `npm run build` erfolgreich.
