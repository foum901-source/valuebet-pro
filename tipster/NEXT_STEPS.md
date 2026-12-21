# Naechste Schritte

## Nach V7 (Stand 21.12.2026)
Noah: die acht Entscheidungen in `docs/V7_STATUS.md` (Erinnerungen zustellen, CRON_SECRET, Datenkonto Kampfsport, Admin-Eingabe für Events, Rechtstexte, KI-Schlüssel, Eigentümer-Rolle, öffentliche Freischaltung bleibt aus).
Claude: Arbeitsliste in `docs/FEATURE_AUDIT.md`; offene Review-Punkte (Menü per Tastatur, kürzere Beitragsarten, Einführung für Glocke, Stern und Tipp, Tage nach Berliner Zeit, N+1 bei „Gespeichert“).

## Nach V6.2 (Stand 21.12.2026)
Noah:
1. Ja oder Nein zur Datenbank-Ergänzung für Antworten und Reaktionen (`docs/V62_DATENBANK.sql`, rein ergänzend).
2. Kampfsport und Tennis: Konto bei einem Anbieter (zum Beispiel UFCalendar) gewünscht? Erst dann prüfe ich die Bedingungen und binde an.
3. iPad und iPhone durchtippen: Übersicht, Match Center, Schnelltipp, Kommentare, Modellgüte.
Claude:
1. Nach Noahs Ja die Datenbank-Ergänzung einspielen und Antworten und Reaktionen im Zusammenspiel prüfen.
2. Tabellenveränderungen und Turnierentwicklungen für die Redaktion (braucht gespeicherte Tabellenstände, bisher nicht vorhanden).
3. Erledigt mit V6.2: Seitensperre ohne Ausnahme für Bild-Endungen, feste Fehlertexte, KI-Entscheidung (eigene Redaktion), kicker abgeschaltet.

## Nach V6.1 (Stand 20.12.2026 abends)
Noah:
0. Masterprompt-Datei V6.1 schicken (sie hing nicht an der Nachricht). Entscheiden, wie es mit der KI-Kurzfassung weitergeht (`docs/V6_STATUS.md`).
1. Die App auf iPad und iPhone ansehen und sagen, was nicht passt.
2. Namen festlegen (sichtbarer Name steht in `lib/brand.ts`).
3. Vor jeder Veröffentlichung: Anwalt (18+, Glücksspiel- und Werberecht, Datenschutz, Nutzungsbedingungen der Datenquellen, Bildrechte für Wappen, Marke).
4. Vercel: Am Repository hängen drei Projekte. Jeder Push baut `valuebet-pro-u1wo` und `valuebet-pro-g8x8`, auch Branches. `g8x8` vom Repository trennen, wenn es nicht gebraucht wird (Settings, Git). Das halbiert die Builds.
Claude, in dieser Reihenfolge und jeweils erst nach Noahs Ja, wo Kosten oder neue Zugänge entstehen:
1. Rückmeldungen vom echten Gerät einarbeiten.
2. Etappe 2 aus `docs/V5_STATUS.md`: F09, F10, danach F11 und F13.
3. Datenquelle für Kampfsport prüfen (Anbieter, Rechte, Kosten) und Noah vorlegen.
4. V6.1 mit der Masterprompt-Datei abgleichen, sobald sie da ist.
4b. Mit dem nächsten Paket geht ein kleiner Commit mit sieben neu aufgenommenen Bildschirmfotos raus (`docs/screenshots/v6`, Nachrichten und Bestätigung). Die Fassungen im ersten V6.1-Push zeigen in der Quellenzeile noch einen früheren Wortlaut. An der App ändert das nichts.
4a. Wechsel ohne Ladezustand auf echten Geräten beobachten (Safari, installierte App). Wenn der erste Aufbau spürbar lange leer bleibt: Dauer messen, dann entscheiden. Keine `loading.tsx` zurückbringen (`tests/v6-navigation.test.ts`).
5. Härtung, mit dem nächsten Paket: Ausnahme für Adressen mit Bildendung aus der Seitensperre nehmen (`middleware.ts`, mit Test und Sicherheitsprüfung). Seit V6.1 zeigen solche Adressen ohne Freigabe keinen App-Rahmen mehr, die Ausnahme selbst besteht noch. `/api/zugang/status` gibt bei einem Fehler den rohen Fehlertext aus, das durch eine feste Meldung ersetzen.
Der Rest dieser Datei ist älter (Stand 19.12.2026).

## Noah (nicht dringend)
1. Vercel: pro Projekt (u1wo, valuebet-pro, g8x8) Settings -> Git -> Ignored Build Step: `[ "$VERCEL_GIT_COMMIT_REF" != "main" ]`
2. 2FA bei Vercel einschalten.
3. Entscheiden: Vercel Pro (Kosten) erst bei kommerzieller Nutzung noetig.
4. Rechtliche Beratung vor Veroeffentlichung/Werbung.
## Claude
1. 20.12. ca. 01:30 UTC: pruefen (tsc/Tests/Build), `git push origin main-tipster:main`, Deployment pruefen, Cron-Schutz testen (ohne Key muss 401 kommen).
2. Nach dem ersten Settle-Lauf: Bilanz pruefen.
3. Aufstellungs-Format am Spieltag pruefen.
4. Modell v2 nur mit Nachweis (lib/backtest.ts).
5. Telegram-Alarme, Ecken/Karten, NBA, Tennis, 3. Liga (siehe IDEAS.md).
## Wartet auf Noahs Ja
- (erledigt 19.12., Tabellen votes, polls, poll_votes angelegt, additiv)

## Stand 19.12.2026 03:15 (lokal committed, noch nicht gepusht)
Neu seit Paket 2: Bilanz-Erweiterungen, Tippspiel + Community (Kommentare, Reaktionen, Moderation), Erinnerungs-Glocke + Telegram-Verknüpfung + Endstand-Meldung (braucht Zeitgeber alle 5 bis 10 Min), Wochenrückblick + Karte, Einstellungen, Rechtliches (Entwurf), Einführungstour, Plan/Credits-Konfiguration (inaktiv), WM/EM/Nations League/Länderspiele (Slugs per ESPN-Abruf geprüft, Modellqualität für Nationalteams ungeprüft). Review-Fixes eingearbeitet.
Offen: Tagesüberblick ab 12 Uhr, Host-Tipp-Rolle, Ecken/Karten, NBA/NHL-Modelle, Aufstellungs-Ticker, Credits-Ledger in DB, Gating, Tennis, Geräte-Sichtprüfung, Anwaltsprüfung, Zeitgeber-Entscheidung.

## 19.12. 21:30 Aufstellungs-Ticker: blockiert bis Quelle geprüft
ESPN-Scoreboard hat keine Aufstellungs-/Verletzungsfelder. Das Summary-Endpoint wurde nur zur Hälfte gelesen (193907 Zeichen, nur 100000 gesehen, Kopie aus dem Cache); in diesem Teil keine rosters/injuries. Nicht angenommen, nicht gebaut. Nächster Schritt: zweite Hälfte (offset 100000) prüfen, oder eine andere verifizierbare Quelle wählen. Bis dahin zeigt die App "Aufstellung nicht verfügbar", nie geratene Daten.
