# Naechste Schritte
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
- Community-Abstimmung braucht eine neue Tabelle `votes` in Supabase (Datei supabase/votes.sql, nur additiv). Ohne sie zeigt die App "noch nicht freigeschaltet".
