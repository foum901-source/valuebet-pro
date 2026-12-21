# Projektstatus ValueBet Pro (Tipster)

## V7 bis V7.3 (21.12.2026)
Soziales Sportnetzwerk, Gruppen, Moderation, Creator, Fan Credits, PRO-AI-Seite (ohne Zahlung), Analysen-Einstieg, Glocke mit echten Zuständen, farbige Sport-Symbole. Beide Datenbank-Erweiterungen mit Noahs Ja eingespielt. Stand, Reviews, Prüfungen und Entscheidungen: `docs/V7_STATUS.md`, Funktionsliste: `docs/FEATURE_AUDIT.md`.

## V6.2 (21.12.2026)
Verbindliche Korrektur in zehn Punkten, Stand und Belege in `docs/V62_STATUS.md`. Wartet auf Noah: Datenbank-Ergänzung für Antworten und Reaktionen auf Kommentare.

## V6.1 (20.12.2026 abends)
Persönliche Sportauswahl für die ganze App, Nachrichten zuerst in der App, fremde Seiten nur nach Bestätigung. Stand, Belege und offene Punkte: `docs/V6_STATUS.md`. Die Masterprompt-Datei V6.1 lag nicht vor.

## V5-Umbau (20.12.2026)
Großer Umbau des sichtbaren Produkts. Seit 20.12.2026 um 17:48 UTC auf `main` (Pull Request 1 „ValueBet Review“, Merge-Commit `815cc54`) und über `valuebet-pro-u1wo` ausgeliefert. In Produktion geprüft: Gäste landen auf `/zugang`. Nicht geprüft: die App hinter der Gerätefreigabe mit echten Daten. Kurzer Stand: `docs/FORTSCHRITT.md`. Stand je Anforderung, Belege und offene Punkte: `docs/V5_STATUS.md`. Designwerte: `docs/DESIGN_SYSTEM.md`. Lokale Abläufe: `tools/e2e/`.
Die Domain maisonsone.com hängt seit 20.12.2026 am Projekt `valuebet-pro-u1wo`. Die öffentliche Vorschau bleibt aus, bis Noah `PUBLIC_PREVIEW=1` selbst setzt.
Alles Weitere in dieser Datei ist älter (Stand 19.12.2026).

Stand: 19.12.2026, 01:50 UTC

## Live (auf main, Vercel-Projekt valuebet-pro-u1wo)
- Sicherheit: Cron-Endpunkte mit CRON_SECRET geschuetzt (wirksam erst nach dem naechsten erfolgreichen Deployment), Sicherheits-Header.

## Lokal fertig, noch NICHT gepusht (Vercel-Build-Limit der Hobby-Stufe erreicht, Push gesammelt am 20.12. ca. 01:30 UTC)
| Commit | Inhalt | Pruefung |
|---|---|---|
| 4ca5998 M2 | Alter/Quelle der Zahlen sichtbar, Quoten max. 30 Min. alt, "veraltet"-Markierung | tsc, Tests, Build gruen |
| 312e4aa M3 | News-Tab (ESPN, nur Ueberschrift/Quelle/Zeit/Link), Aufstellung auf Spielseite | Aufstellungs-Format NICHT live geprueft (Annahme) |
| a607bb1 M5 | Favoriten (Ligen, nur im Browser des Geraets) | Tests gruen |
| d5024cc M6 | /api/health (nur freigegebene Geraete) | Tests gruen |
| d5fae0d M4 | Walk-forward-Test + Freigabe-Schranke fuer Modell v2. Modell selbst unveraendert | Tests mit synthetischen Daten, keine echte Modellaussage |
| 94b1d2f Review | Funde des unabhaengigen Reviews behoben (echter Abrufzeitpunkt, Link-Allowlist espn.com, Aufstellung nur Fussball, Favoriten-Leerzustand, Health nur Admin, Backtest mit Log Loss und Saison) | 63 Tests gruen |
| 6b2d821 M7 | Dunkles Design, Logo, SVG-Icons, Skala auf Balken, App-Icon, Manifest | Optisch NICHT auf einem Geraet geprueft |

Letzter Stand der Pruefungen: Typecheck 0 Fehler, 63 Tests gruen, Build ok.
Unabhaengiges Review (Opus-Agent, read-only) hat 10 Befunde geliefert, davon 9 behoben; offen: kein echter Browser-Test, keine Fixture mit echter ESPN-Aufstellung.
"Seite erstellt" auf der Startseite ist die Renderzeit; die Spieldaten selbst koennen bis zu 10 Min. aelter sein (ESPN-Cache).

## Bekannte Grenzen
- Modell v2 wird erst gebaut, wenn genug echte Ergebnisse da sind (mind. 300 Spiele, Konfidenzintervall der Brier-Differenz unter 0).
- Bilanz bleibt leer bis zum ersten Settle-Lauf (Cron 06:17 UTC).
- OddsPapi: nur Premier League verifiziert, 250 Anfragen/Monat.
- Verletzungen/Sperren nicht angebunden.
- Rechtliches (Gluecksspiel-/Werberecht) vor Veroeffentlichung mit Anwalt klaeren.

## Nachtrag 19.12.2026 ~03:25
Lokal committed (nicht gepusht, Push geplant 20.12. 01:30 UTC): Tippspiel + Community, Bilanz-Erweiterungen, Erinnerungs-Glocke + Telegram, Wochenrückblick, Einstellungen, Rechtliches (Entwurf), Einführungstour, Tagesüberblick, WM/EM/Nations League/Länderspiele, Credits (Tabelle `redemptions` in Supabase angelegt), Premium-Vorschau (Gating aus), Review-Fixes.
Checks: tsc sauber, 123 Tests grün, Build ok. Nicht geprüft: Aussehen auf dem iPad, Live-Verhalten der neuen APIs, Telegram-Verknüpfung, Nationalmannschafts-Modelle.
Wichtig: Erinnerungen vor Anpfiff brauchen einen Zeitgeber (alle 5 bis 10 Min). Auf Vercel Hobby nicht möglich.
