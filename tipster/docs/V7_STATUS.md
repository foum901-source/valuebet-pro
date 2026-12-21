# V7 bis V7.3: Stand, Prüfungen, offene Entscheidungen (21.12.2026)

Umfang: V6.3 (Produkt-Upgrade) ging laut Noah in V7 auf. Dazu V7 (Funktionsprüfung und Qualität), V7.1 (soziales Sportnetzwerk), V7.2 (Community ohne Betreiber) und V7.3 (Geschäftsmodell). Funktionsliste mit Status: `FEATURE_AUDIT.md`. Bildschirmfotos vorher (Stand V6.2) und nachher in sechs Größen: `screenshots/v7/`.

## Was gebaut wurde
- **Glocke und Tipp**: getrennte Zustände nur aus echten Serverantworten (`lib/bellsync.ts`), letzter Wunsch gewinnt, Abmelden auch nach Anpfiff, eigener Zustand „Abmelden fehlgeschlagen“. Spiele bis 31 Tage im Voraus (`actionDay`, `findMatchForAction`), Quelle aus: 503.
- **Datenbank** (beide von Noah freigegeben, eingespielt, Rückweg-Skripte liegen bei): `V62_DATENBANK.sql` (Antworten und Reaktionen auf Kommentare, Löschen eines Kommentars mit Antworten wird verhindert) und `V7_SOCIAL_DATENBANK.sql` (18 neue Tabellen: Profile-Erweiterung, Gruppen, Mitglieder, Einladungen, Beiträge, Reaktionen, Speichern, Folgen, Freundschaften, Blockieren, Benachrichtigungen, Meldungen, Moderationsprotokoll, Creator-Bewerbungen, Credit-Ledger, Berechtigungen, Gegenstände, Besuchstage, KI-Nutzung; zwei Funktionen für Gutschrift und Einlösen nur für den Server). Nach dem Einspielen geprüft: alle Tabellen mit RLS, Funktionen nur für `service_role`.
- **Community** (`lib/social/*`, `app/api/{beitraege,kommentar,profil,social,gruppen,umfrage,aktivitaet,creator,moderation,credits,betreiber}`): Feed mit fünf Reitern, Beitragsarten, Umfragen, Fan-Duelle mit Auswertung, Diskussion an jedem Spiel direkt unter den Spieldaten, Gruppen ohne Betreiberfreigabe, Profile, Freunde, Aktivitätszentrum, Moderation mit Protokoll, Creator-Bewerbung und -Prüfung, Betreiber-Übersicht mit echten Zahlen, Fragen der App (gekennzeichnet, aus echten Spielen).
- **Geschäftsmodell**: alles Grundlegende kostenlos, PRO AI als Seite mit Testpreisen 9,99 € im Monat und 89,99 € im Jahr (nur Konfiguration, `PAYMENTS_ENABLED=false`), Fan Credits mit Ledger. PRO-AI-Artikel im Shop gesperrt, bis PRO AI Funktionen hat.
- **Analysen**: neuer Einstieg mit Modellübersicht (siehe `FEATURE_AUDIT.md`), Datenquellen und Ladefehler nach Sportauswahl gefiltert.
- **Design**: farbige Sport-Symbole (`components/SportArt.tsx`), Entwicklerhinweise aus der Produktansicht entfernt, Touch-Ziele 44 px.

## Unabhängige Reviews (5, Agenten auf dem echten Stand, nur gelesen)
| Review | Modell | Befunde | Behoben |
|---|---|---|---|
| Technik | Opus | 3 hoch, 5 mittel, 4 niedrig | alle hohen und mittleren; niedrig: Erwähnungen gefiltert, Massenbenachrichtigungen nach der Antwort in Zehnergruppen, Reaktionen nacheinander. Offen: N+1 bei „Gespeichert“ (bis 100 Beiträge) |
| Sicherheit und Rechte | Opus | 3 mittel, 7 niedrig, keine Injection, kein IDOR, kein XSS | alle bis auf: automatisches Ausblenden ab 3 Meldungen bleibt (Melden braucht jetzt ein Profil und Zugriff; jedes Gerät braucht ohnehin eine Freigabe) |
| Daten und Modell | Opus | 3 hoch, 7 mittel | PRO AI gesperrt und ehrlich beschriftet; Vergleich erst ab 30 Spielen mit Zufallshinweis; „immer Heimsieg“ statt Serien; Kalibrierung nur Ergebnis mit Intervall; offene Spiele gezählt statt Zeilen; Stand der Auswertung; Auswahl offengelegt; Duelle verfallen; Texte. Offen: Tage nach UTC |
| Design und Bedienung | Sonnet | 12 | Zeitform beim Senden, Preise als „geplant“, Touch-Ziele, Anpinnen nur für Admins, „Neu“ für Bildschirmleser, Fehlermeldung beim Gelesen-Markieren, Begriffe. Offen: Tastaturbedienung des Menüs (Pfeiltasten) |
| Neue Nutzer | Sonnet | 10 Reibungspunkte | Namenswahl im Match Center sichtbar, Credits-Text, Sichtbarkeit der Gruppen erklärt, Hot Take erklärt. Offen: kürzere Auswahl der Beitragsarten, Einführung für Glocke, Stern und Tipp |

Hinweis zu den Bildschirmfotos: Sie stammen aus der lokalen Testumgebung mit erfundenen Mannschaften (Hafenstadt, Südkap) und erfundenen Testnamen. In Produktion kommen die Spiele aus ESPN und OpenLigaDB.

## Prüfungen (Ergebnis des letzten Laufs, 21.12.2026)
- Typprüfung: ohne Fehler. Unit-Tests: 401 von 401 (48 Dateien), darunter isolierte Datenbanktests der beiden Migrationen (PGlite).
- Schnittstellen mit drei Testkonten A, B, C und Admin (`tools/e2e/social-api.mjs`): 51 von 51.
- Browser mit drei Konten (`tools/e2e/social-browser.cjs`): 20 von 20.
- Gesamtablauf (`tools/e2e/flow.cjs`, ohne Netz): 117 von 117.
- Build: siehe Pull Request (Vercel).

### Testprotokoll Browser (TEST 01–20)
| Nr. | Ablauf | Ergebnis |
|---|---|---|
| 01–03 | Profile A, B, C anlegen | BESTANDEN |
| 04 | A veröffentlicht im Feed | BESTANDEN |
| 05 | B sieht den Beitrag (Handy) | BESTANDEN |
| 06 | B kommentiert | BESTANDEN |
| 07 | C: Gefällt mir bleibt nach Neuladen | BESTANDEN |
| 08 | A antwortet | BESTANDEN |
| 09 | B sieht die ungelesene Meldung oben rechts | BESTANDEN |
| 10 | B findet die Antwort im Aktivitätszentrum | BESTANDEN |
| 11 | A gründet eine private Gruppe | BESTANDEN |
| 12 | B stellt eine Beitrittsanfrage | BESTANDEN |
| 13 | A bestätigt, B ist Mitglied | BESTANDEN |
| 14 | C sieht keine privaten Inhalte | BESTANDEN |
| 15 | B schreibt in der Gruppe | BESTANDEN |
| 16 | A reagiert, gespeichert | BESTANDEN |
| 17 | B verlässt die Gruppe und verliert den Zugriff | BESTANDEN |
| 18 | Match Center: Diskussion direkt unter dem Spiel | BESTANDEN |
| 19 | Match Center: Beliebt, Neueste, Live | BESTANDEN |
| 20 | Keine Seitenfehler | BESTANDEN |
Nicht geprüft: echtes iPhone oder iPad (nur Browser-Fenster in diesen Größen), Produktion hinter der Gerätefreigabe.

## Datenquellen-Matrix (Stand 21.12.2026, vor V7.4; aktueller Stand in `SPORTS_DATA_SOURCES.md`, Ergänzung V7.4)
| Sport / Wettbewerb | Anbieter | Abruf | Kosten | Rechte | Status |
|---|---|---|---|---|---|
| Fußball (Topligen, Pokale), NBA, NHL | ESPN Site API (inoffiziell) | Tagesübersicht beim Aufruf, zwischengespeichert | 0 € | kommerzielle Nutzung nicht geprüft | in Betrieb |
| 3. Liga, DEL, Frauen-Bundesliga | OpenLigaDB | wie oben | 0 € | ODbL, Namensnennung | in Betrieb |
| UFC, OKTAGON, PFL | UFCalendar (100 Abrufe/Monat), Cito API (500/Monat) | – | kostenloser Zugang mit Konto | nicht geprüft | **Konto nötig (Noah)** |
| ESPN MMA und Tennis | ESPN (inoffiziell) | – | 0 € | wie ESPN | nicht geprüft (Abruf in dieser Sitzung nicht freigegeben), nächster Kandidat ohne Konto |
| Tennis sonst | kostenlose Angebote sind Abgreifdienste oder kostenpflichtig | – | – | ungeklärt | offen |
| DEL2, Frauen 2. Bundesliga, Boxen, GMC, E-Sport | keine geprüfte Quelle | – | – | – | offen; Ersatz wäre eine Admin-Eingabe von Events (braucht eine neue Tabelle, also eine Freigabe) |

## Entscheidungen für Noah (eine Liste)
1. **Erinnerungen zustellen**: In Vercel `REMINDERS_LIVE=1` setzen und einen Zeitgeber für `/api/erinnerung` einrichten (Vercel Schedules oder ein externer kostenloser Zeitgeber; die Taktung im Hobby-Tarif prüfe ich vor dem Einrichten). Bis dahin zeigt die App ehrlich „gespeichert, Zustellung noch nicht aktiv“.
2. **CRON_SECRET** in Vercel prüfen: Ohne den Wert sind die Auswertungs-Endpunkte offen (nicht geprüft, da Werte nicht ausgelesen werden).
3. **Datenkonto für Kampfsport** (UFCalendar oder Cito API): ja oder nein. Danach Tennis.
4. **Admin-Eingabe für Events** ohne Quelle (DEL2, Boxen, E-Sport): braucht eine neue Tabelle. Ja oder nein.
5. **Impressum und Datenschutz**: Texte von dir oder einem Anwalt (ich bin kein Anwalt).
6. **KI-Schlüssel** für den Chat und spätere PRO-AI-Funktionen: noch nichts gebucht. Kostenvergleich siehe unten.
7. **Eigentümer-Rolle**: optional `OWNER_DEVICE_IDS` in Vercel mit deiner Geräte-ID; ohne den Wert gilt dein Admin-Gerät als Admin.
8. **Öffentliche Freischaltung**: bleibt aus (`PUBLIC_PREVIEW` unverändert).

## KI-Kosten (Planung, nichts gebucht)
PRO AI soll erklären, nicht rechnen: Zahlen kommen aus dem getesteten Modell, das Sprachmodell formuliert. Grobe Rechnung je ausführlicher Analyse: etwa 2.000 Wörter Eingabe und 400 Wörter Ausgabe. Preise der Anbieter ändern sich; vor einer Buchung prüfe ich die aktuellen Listenpreise und lege einen Vergleich mit Quelle vor. Die Tabelle `ai_usage` ist angelegt, die Erfassung im Chat ist noch nicht eingebaut.

## Native Apps später
Die App spricht nur über eigene Schnittstellen (`/api/*`) mit dem Server und hält keinen Zustand im Server außerhalb der Datenbank. Eine spätere iOS- oder Android-App kann dieselben Schnittstellen nutzen; nötig wären dann Konten statt Gerätecookies (Selbstregistrierung ist vorbereitet, nicht gebaut) und Push-Benachrichtigungen statt Telegram.

## Nachtrag V7.4/V7.5 (21.12.2026 abends, Noah unterwegs, Auftrag „mach alles selber“)
- Echte Daten statt Demo: UFC, PFL, ATP, WTA (ESPN), OKTAGON, Boxen, DEL2 (TheSportsDB), Nachrichten zu UFC und Tennis, Tennis-Weltrangliste, Women's Super League, Champions League der Frauen. Grenzen: `SPORTS_DATA_SOURCES.md`.
- Erinnerungen: kostenloser Zeitgeber als GitHub Action (`.github/workflows/erinnerungen.yml`, alle 10 Minuten). Bleibt untätig, bis im Repository das Secret `CRON_SECRET` (gleicher Wert wie in Vercel) hinterlegt ist. Danach in Vercel `REMINDERS_LIVE=1`, dann zeigt die Glocke „aktiv“.
- CRON_SECRET in Vercel: konnte ich nicht prüfen, das Vercel-Projekt `valuebet-pro-u1wo` ist für meinen Zugang nicht sichtbar.
