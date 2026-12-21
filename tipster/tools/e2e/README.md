# Lokale Abläufe und Bildschirmfotos

Alles hier läuft nur lokal und nur mit erfundenen Daten. Es berührt weder echte Datenquellen noch die echte Datenbank und ändert keine Einstellung in Produktion.

1. `tools/e2e/run.sh` baut die App und startet zwei Instanzen: Port 3100 als Gastvorschau, Port 3101 als freigegebenes Testgerät mit einer Datenbank im Arbeitsspeicher.
2. `PLAYWRIGHT=<Pfad zu playwright> node tools/e2e/flow.cjs` prüft die Abläufe (Heute, Filterzeiten, Meine Tipps, Tabellen, Spielplan, Gastschutz, Tipp und Glocke auf dem Testgerät). Mit `CHROME=<Pfad>` nimmt es einen vorhandenen Chrome.
3. `node tools/e2e/shoot.cjs <playwright> <prefix> <viewports> '<{"name":"/pfad"}>' [light|dark]` macht Bildschirmfotos.

Playwright ist bewusst keine Abhängigkeit der App. `npm test` braucht es nicht.

Seit V6.1: Die Abläufe starten mit gesetzter Sportauswahl (Cookie `tp_sports=alle`), damit die Abfrage beim ersten Öffnen nur dort erscheint, wo sie geprüft wird. `shoot.cjs` kennt dafür `SPORTS=fussball.eishockey` (Auswahl) und `SPORTS=-` (keine Auswahl, zeigt die Abfrage). Die drei Testquellen für Nachrichten zeigen auf reservierte Beispielnamen (`.example`). Der Testbrowser beantwortet fremde Adressen selbst und hat keinen Weg nach außen (alles außer localhost ginge über einen Proxy, den es nicht gibt): Kein Lauf erreicht eine echte Seite.

Ein Block der Abläufe spielt ein wiederkehrendes Gerät (Cookie `tp_tz` gesetzt) und wiederholt 40 Wechsel innerhalb einer Seite. Ein neuer Browser lädt wegen der Zeitzone einmal neu und zeigt Fehler im Zwischenspeicher der Navigation deshalb nicht.

Seit V6.2: Die Abläufe prüfen das iPad ohne Detailansicht, die neun Bereiche, die Modellgüte, „nur Eishockey“ auf sieben Seiten, den Schnelltipp und den Kommentarbereich. `mock-supabase.mjs` liefert dafür 140 erfundene ausgewertete Vorhersagen. Die Testquellen für DEL, Frauen-Bundesliga und 3. Liga sind absichtlich nicht nachgebaut, die App zeigt dort einen Ladefehler (so wird der Fehlerhinweis mitgeprüft). Wer `flow.cjs` kurz vor Mitternacht (UTC) startet, kann Fehlschläge bei Prüfungen bekommen, die anstehende Spiele brauchen.
