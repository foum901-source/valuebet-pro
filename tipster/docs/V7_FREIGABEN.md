# V7: Freigabeliste Datenbank

Stand 21.12.2026. Gesammelte produktive Datenbankänderungen für V7.1 bis V7.3. Bereits eingespielt (freigegeben in V7.1): `docs/V62_DATENBANK.sql` (Antworten und Reaktionen auf Kommentare).

## Zur Freigabe: `docs/V7_SOCIAL_DATENBANK.sql`

Rein ergänzend, keine Tabelle und keine Zeile wird gelöscht. Zwei Regeln ändern sich: Kommentare dürfen statt an einem Spiel an einem Beitrag hängen, und Reaktionen kennen zusätzlich „Gefällt mir“.

| Bereich | Tabellen und Spalten | Wofür |
|---|---|---|
| Profile | `profiles` + Biografie, Profilbild (Farbe und Zeichen, kein Upload), Lieblingsvereine, Lieblingssportarten, privat, Tipps öffentlich, Rolle, verifiziert, Benachrichtigungswünsche | Persönliche Sportprofile, Privatsphäre, Rollen |
| Beiträge | `posts`, `post_reactions`, `saves`; `comments` + Beitrag, bearbeitet, gelöscht | Feed, Gruppenbeiträge, Gefällt mir, Speichern, Bearbeiten und Löschen |
| Beziehungen | `follows`, `friendships`, `blocks` (Blockieren und Stummschalten) | Folgen, Freundschaftsanfragen, Schutz |
| Gruppen | `groups`, `group_members`, `group_invites` | Öffentliche, private und geschlossene Gruppen, Rollen, Einladungslinks |
| Umfragen und Fan-Duelle | `polls` + Ersteller, Gruppe, Schluss, Spiel, These, Ergebnis | Nutzer-Umfragen und messbare Thesen mit Zeitstempel |
| Aktivitätszentrum | `notifications` (gleiche ungelesene Meldungen werden gebündelt) | Antworten, Reaktionen, Erwähnungen, Follower, Anfragen, Ergebnisse |
| Moderation | `reports`, `moderation_logs` | Melden, Prüfen, Protokoll der Entscheidungen |
| Creator | `creator_applications` | Bewerbung, Prüfung, Freigabe |
| Fan Credits und Premium | `credit_ledger`, `entitlements`, `user_items`, Funktionen `award_credits` und `redeem_credits` | Kontobuch ohne doppelte Gutschrift, Tageslimits, atomares Einlösen, Premium-Tage ohne Verkürzung |
| Betreiberzahlen | `activity_days`, `ai_usage` | Aktive Nutzer, Nutzerbindung, KI-Kosten (keine Inhalte) |

Sicherheit: Zeilenschutz auf jeder neuen Tabelle, keine öffentlichen Regeln, nur der Server liest und schreibt. Die beiden Funktionen darf nur der Server aufrufen.

Geprüft: `tests/v7-social-migration.test.ts` in einer isolierten Postgres-Instanz (zweimal einspielen, Regeln, Credits, Rückgängig, erneut einspielen).

Rückgängig: `docs/V7_SOCIAL_DATENBANK_ZURUECK.sql` (löscht dann alle neuen Inhalte, nur auf ausdrückliches Ja).
