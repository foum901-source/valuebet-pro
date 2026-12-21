# Funktionsprüfung (V7, Stand 21.12.2026)

Grundlage: zwei Bestandsaufnahmen aller Seiten und Schnittstellen (Agenten, nur gelesen), fünf unabhängige Reviews auf dem echten Stand (Technik, Sicherheit, Daten und Modell, Design, neue Nutzer) und die Testläufe unten. Status: **fertig** (benutzt, getestet), **teilweise** (läuft, aber mit benannter Lücke), **offen** (nicht gebaut), **extern** (braucht eine Entscheidung oder ein Konto von Noah).

## Definition of Done (für jede Funktion)
1. Echte Daten mit Quelle und Zeitpunkt, oder ein ehrlicher Leerzustand. Keine erfundenen Werte im echten Bereich.
2. Fehler werden als Fehler gezeigt (nie als Erfolg, nie als leere Liste).
3. Rechte auf dem Server geprüft (RLS ist an, ohne Policies: alles läuft über die Schnittstellen).
4. Unit-Test oder E2E-Test für den Kernfall und die wichtigsten Fehlerfälle.
5. Auf Handy (390 px) und iPad bedienbar, Touch-Ziele mindestens 44 px.

## Übersicht

| Bereich | Status | Was fehlt / Hinweis |
|---|---|---|
| Glocke (Benachrichtigung) | teilweise | Zustände getrennt (gemerkt, wird eingerichtet, aktiv, gespeichert ohne Zustellung, Telegram nötig, Fehler, aus, Abmelden fehlgeschlagen). Letzter Wunsch gewinnt. Abmelden geht auch nach Anpfiff an den Server. **Zustellung**: Der Erinnerungsdienst läuft nur, wenn `REMINDERS_LIVE=1` gesetzt ist und ein Zeitgeber `/api/erinnerung` regelmäßig aufruft (extern). |
| Tipp und Glocke für spätere Spiele | fertig | Heute, morgen, Tag 7, 14, 30 (Tageshinweis vom Gerät, Spiel und Anstoßzeit immer aus der Quelle). Quelle nicht erreichbar: 503 statt „nur vor Anpfiff“. |
| Favoriten (Stern) | teilweise | Auf dem Gerät gespeichert, nicht kontoübergreifend (es gibt nur Gerätezugänge). |
| Community-Feed | fertig | Reiter Für dich, Folge ich, Gruppen, Trending, Freunde; Beitragsarten; Reaktionen; Speichern; Teilen; Bearbeiten und Löschen; Melden. |
| Diskussion an jedem Spiel | fertig | Direkt unter den Spieldaten, Sortierung Beliebt, Neueste, Live; Antworten, Reaktionen, Erwähnungen. |
| Gruppen | fertig | Öffentlich, privat (Anfrage), geschlossen (nur Einladung), Rollen, Einladungslinks (atomar gezählt, ungültig nach Entfernen oder Sichtbarkeitswechsel), Rangliste. |
| Profile, Folgen, Freunde, Blockieren, Stummschalten | fertig | Profile privat oder öffentlich; Tipps standardmäßig privat (auch in der Tippliste am Spiel). |
| Aktivitätszentrum | fertig | Gebündelt, getrennt von der Spielglocke, Zähler oben rechts. |
| Fan-Duelle und Hot Takes | fertig | Auswertung im täglichen Lauf: erst Gutschrift, dann Ergebnis; abgesagt, verlegt oder nach 7 Tagen ohne Endstand ungültig. |
| Moderation | fertig | Meldungen, Verwarnung, befristete und dauerhafte Sperre, Rollen, Protokoll; Aktionen nur gegen niedrigere Rollen; Sperren werden nie verkürzt; gemeldete Inhalte nicht bearbeitbar. |
| Creator | teilweise | Bewerbung, Prüfung, Freigabe, Profil, Dashboard mit echten Zahlen. Bezahlte Kanäle aus (V7.3). |
| Fan Credits | teilweise | Ledger auf dem Server, Tageslimits, Einlösen atomar. Einlösbar sind nur Profil-Extras. **PRO-AI-Artikel gesperrt**, bis PRO AI echte Funktionen hat. |
| PRO AI | offen | Seite mit Testpreisen (nur Konfiguration, keine Zahlung). Keine freigeschaltete KI-Funktion. |
| Analysen-Einstieg | fertig | Trefferquote mit Stichprobe und Stand der Auswertung, Vergleich nur ab 30 Spielen je Zeitraum mit Zufallshinweis, Vergleich „immer Heimsieg“ und Raten, Woche, Kalibrierung (nur Ergebnis-Vorhersagen, 95-%-Intervall, kleine Bereiche blass), je Sportart und Wettbewerb, tägliche Fehlerauswertung, Datenquellen je Sportauswahl. |
| Modell | teilweise | Nicht validiert (kein unberührter Testzeitraum mit genug Spielen). Keine automatische Modelländerung. |
| Sport-Symbole | fertig | Farbige, einheitliche Symbole in Sportleiste und Sportauswahl. |
| UFC, PFL, ATP, WTA (ESPN), OKTAGON, Boxen, DEL2 (TheSportsDB) | teilweise | Seit V7.4 echte Ansetzungen und Ergebnisse ohne Konto; Grenzen je Quelle in `SPORTS_DATA_SOURCES.md` (Ergänzung V7.4). Keine Modellrechnung, keine Tipps. |
| E-Sport, GMC, Frauen 2. Bundesliga | extern | Keine geprüfte freie Quelle. |
| Impressum, Datenschutz | extern | Rechtstexte fehlen; Noah oder Anwalt. |
| Frag-Tipster (Chat) | extern | Braucht einen KI-Schlüssel; kein Dienst gebucht. |

## Priorisierte Arbeitsliste nach V7
1. Erinnerungen zustellen (Zeitgeber, `REMINDERS_LIVE=1`), dann Glocke als „aktiv“ sichtbar.
2. Datenquelle für MMA (UFC/OKTAGON) mit Konto, danach Tennis.
3. Impressum und Datenschutz.
4. PRO AI: erste echte Funktion (z. B. ausführliche Spielanalyse aus den vorhandenen Modellzahlen), erst danach Credits-Einlösung öffnen.
5. Modellvalidierung mit unberührtem Testzeitraum (siehe `AI_MODEL_VALIDATION.md`).
6. Selbstregistrierung (Konten statt nur Gerätefreigabe) für Favoriten und Profile über Geräte hinweg.
