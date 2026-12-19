# ValueBet Pro (Tipster) – Projektstatus (Stand 2026-12-19, 01:20)
Arbeitszweig lokal `main-tipster`, Auslieferung per `git push origin main-tipster:main` (Vercel-Projekt `valuebet-pro-u1wo`, Root `tipster`). Positionierung: reine Analyse-/Info-App, keine Wetten, keine Buchmacher-Links, keine Einsatzempfehlungen.

| Bereich | Status |
|---|---|
| Engine (Quoten, Marge, Poisson, Abrechnung), Kennzahlen (Brier, LogLoss, Wilson) | FERTIG, 37 Tests grün (5 Dateien) |
| Startseite im Flashscore-Stil, Liga-Seiten (7/14/30 Tage), Spielseite | LIVE, visuell nicht geprüft (kein Screenshot-Zugriff hinter Login) |
| Sportarten | Fußball (inkl. 3. Liga), NHL, NBA (ohne Modell) |
| Value-Seite | Premier League, Quoten max. 30 Min. alt, keine Einsatzempfehlung |
| Bilanz-Seite | GEBAUT; leer bis die erste Auswertung (settle-Cron) Ergebnisse einträgt |
| Chat-Bot | LIVE; Web-Suche UNGETESTET; Antwortsicherheit = Selbsteinschätzung der KI |
| Telegram | Verbunden, tägliche Top-3 per Cron |
| Sicherheit | Gerätefreigabe, Sicherheits-Header, Cron-Schutz per `CRON_SECRET` (gesetzt 19.12.) |
| News, Aufstellungen, Favoriten, dunkles Design, PWA-Icon | OFFEN (Mission M3, M5, M7) |
| Ecken/Karten, Tennis, NBA-Modell, weitere OddsPapi-Ligen | OFFEN |
| Rechtliches (Anwalt, Impressum, Datenschutz, 18+, Datenlizenzen ESPN/OddsPapi), App Store | OFFEN, vor Veröffentlichung klären |
