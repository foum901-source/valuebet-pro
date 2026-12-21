# Fortschritt

Kurzer Stand für den Wiedereinstieg. Bei einem Kontextwechsel zuerst diese Datei, dann `docs/V62_STATUS.md`, `docs/V6_STATUS.md`, `docs/V5_STATUS.md` und den Git-Diff lesen.

| | |
|---|---|
| Referenzstand vor dem Umbau | Commit `55848e1` auf `main` |
| Arbeit | V5-Umbau, Pull Request 1 „ValueBet Review“, am 20.12.2026 um 17:48 UTC nach `main` gemergt. Merge-Commit `815cc54`, geprüfter Commit `8292477`, beide mit demselben Dateibaum. |
| Auslieferung | Vercel meldet für `815cc54` im Projekt `valuebet-pro-u1wo` „Deployment has completed“. Live als Gast geprüft: `/`, `/demo`, `/analysen/werkzeuge` und `/nachrichten` führen auf `/zugang`, `/api/tipp?mine=1` antwortet „Kein Zugang“, die Zugangsseite zeigt das neue Design. |
| Stand | D01–D04 und V01–V10 umgesetzt oder als Demo, Einzelheiten in `docs/V5_STATUS.md` |
| V6.1 (20.12.2026 abends) | Persönliche Sportauswahl für die ganze App (R13), Nachrichten zuerst in der App und fremde Seiten nur nach Bestätigung (R09). Einzelheiten in `docs/V6_STATUS.md`. Die Masterprompt-Datei V6.1 lag nicht vor. KI-Kurzfassung nicht gebaut, Rechte nicht geklärt. Beim Prüfen behoben: Wechsel innerhalb einer Seite blieben ohne Wirkung (Auslöser `app/loading.tsx`, seit 19.12. in Produktion), jetzt ohne Ladezustand um die Seite und mit einem Sicherheitsnetz (`components/Pending.tsx`). Alle Links kommen aus `components/Link.tsx`. |
| Bestandene Prüfungen | Typecheck, 355 Tests, Build, 100 Ablaufprüfungen mit Offline-Fall, siehe `docs/V6_PRUEFUNG.md` (V5: `docs/V5_PRUEFUNG.md`) |
| Offene Prüfungen | Die App hinter der Gerätefreigabe in Produktion mit echten Daten, echtes iPad und iPhone, Safari, echte Live-Spiele, echte Nachrichtenquellen |
| Bekannte Lücken | Adressen mit Bildendung (zum Beispiel `/ligen/x.png`) umgehen die Seitensperre. Gäste sehen dort nur den App-Rahmen mit „Nicht gefunden“, keine Inhalte. Die Regel in `middleware.ts` soll enger werden. |
| Builds | Jeder Push baut bei Vercel zwei Projekte (`valuebet-pro-u1wo` und `valuebet-pro-g8x8`), auch Branches. Das alte Projekt `valuebet-pro` überspringt den Build. Deshalb weiter gebündelt pushen. |
| Kosten | Keine neuen Dienste, Abos oder bezahlten Aufrufe. Der Assistent nutzt weiter den vorhandenen Schlüssel und nur auf freigegebenen Geräten. |
| Öffentliche Vorschau | Aus. `PUBLIC_PREVIEW` wurde nicht angefasst. |
| V6.2 (20./21.12.2026) | Verbindliche Korrektur in zehn Punkten: Übersicht ohne Detailansicht, neun Bereiche, Modellgüte neu, Sportauswahl strikt, eigene Redaktion, Kommentare und Schnelltipp, Aktualisieren, DEL und Frauen-Bundesliga, Sicherheitspunkte. Einzelheiten in `docs/V62_STATUS.md`. Offen: Datenbank-Ergänzung für Antworten und Reaktionen (`docs/V62_DATENBANK.sql`, wartet auf Noahs Ja). |
| Nächster Schritt | Masterprompt-Datei V6.1 von Noah, Abgleich damit. Rückmeldung von Noah am echten Gerät. Danach Etappe 2 (F09, F10, dann F11 und F13). |

Offene Entscheidungen von Noah: sichtbarer Name, Bezahlkanäle für Creator (F17), ob die „Selbsteinschätzung der KI“ im Assistenten bleibt, Datenquelle und Budget für Kampfsport. Neu: Weg für die KI-Kurzfassung (Erlaubnis der Quellen, lizenzierter Dienst oder nur eigene Daten) und Umgang mit kicker vor einer Veröffentlichung.
