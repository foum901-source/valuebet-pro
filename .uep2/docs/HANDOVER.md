# Übergabe ValueBet Pro (Stand 19.12.2026, ca. 00:50)

## Wer und wie
Noah arbeitet nur vom iPad, spricht Deutsch, will Schritt für Schritt mit ausführlichen Erklärungen. Qualität vor Tempo: nichts erfinden, Grenzen offen nennen, Prüfungen mit echten Ergebnissen. Pushs und Deployments für die App im Ordner `tipster` darf Claude selbstständig machen (nach grünen Tests). Nachfragen bei: Geld, neue Zugänge/Schlüssel, Löschen, altes Projekt `valuebet-pro` (maisonsone.com) nicht anfassen. Claude tippt nie Passwörter, Schlüssel oder Tokens selbst ein.

## Technik
Next.js 15 (Ordner `tipster`), Vercel-Projekt `valuebet-pro-u1wo`, Supabase-Projekt `valuebet-pro` (sxszjyligeekinkkawxv), GitHub `foum901-source/valuebet-pro`, Arbeitszweig `main-tipster`, Push mit `git push origin main-tipster:main`. Datenquellen: ESPN (Spiele, Tabellen), OddsPapi (Quoten, nur Premier League, 250 Abrufe/Monat), OpenAI (Bot). Telegram-Bot `Speedy167bot`, Token in Vercel.
Prüfen vor jedem Push: `npx tsc --noEmit`, `npx vitest run`, `npx next build`.

## Fertig
Geräte-Freigabe mit Laufzeit, 30 Ligen + NHL + NBA (Spielplan), Startseite mit 14-Tage-Leiste, Ligaseiten mit 7/14/30 Tagen, Modell (Poisson, Lernfaktor), Value-Seite (nur Vergleich Modell/Marktquote, keine Einsatzempfehlung), Spiel-Chat mit Websuche und Antwortsicherheit, Bilanz-Seite (Brier, Log-Loss, Kalibrierung), tägliche Snapshot/Auswertung, Telegram-Tagesalarm.

## Offen (Mission in .uep2/mission.json)
M1 Sicherheit (lokale Änderungen: Cron-Schutz per CRON_SECRET, Sicherheits-Header, nicht gepusht), M2 Alter/Quelle der Zahlen, M3 News und Aufstellungen, M4 Modell v2 nur bei Nachweis, M5 Favoriten, M6 Zuverlässigkeit, M7 dunkles Design + App-Icon, M8 Doku. Dazu: Websuche des Bots ungetestet; Bilanz noch leer (erste Auswertung heute früh); Anwaltsprüfung vor Veröffentlichung; Ideenliste `tipster/IDEAS.md`.

## Qualitätspaket
UEP MAX V1/V2 (Profil sports) liegt auf dem Zweig `uep-pack` unter `.claude/` und `.uep2/`. Agents/Skills laden nur in einer Sitzung, die im Projekt startet. Für neue Apps dasselbe Paket mit passendem Profil installieren (`install.py --profile ...`, erst Dry-Run).
