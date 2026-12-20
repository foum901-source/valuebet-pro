# Lokale Abläufe und Bildschirmfotos

Alles hier läuft nur lokal und nur mit erfundenen Daten. Es berührt weder echte Datenquellen noch die echte Datenbank und ändert keine Einstellung in Produktion.

1. `tools/e2e/run.sh` baut die App und startet zwei Instanzen: Port 3100 als Gastvorschau, Port 3101 als freigegebenes Testgerät mit einer Datenbank im Arbeitsspeicher.
2. `PLAYWRIGHT=<Pfad zu playwright> node tools/e2e/flow.cjs` prüft die Abläufe (Heute, Filterzeiten, Meine Tipps, Tabellen, Spielplan, Gastschutz, Tipp und Glocke auf dem Testgerät). Mit `CHROME=<Pfad>` nimmt es einen vorhandenen Chrome.
3. `node tools/e2e/shoot.cjs <playwright> <prefix> <viewports> '<{"name":"/pfad"}>' [light|dark]` macht Bildschirmfotos.

Playwright ist bewusst keine Abhängigkeit der App. `npm test` braucht es nicht.
