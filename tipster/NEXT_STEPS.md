# Nächste Schritte
1. Lokal in Claude Code: `cd tipster && npm i && npm run dev`, Home öffnen, prüfen ob ESPN-Spiele und Modellwerte erscheinen. Wenn Tabellen fehlen: Feldnamen in `lib/providers/espn.ts` (`standings`) anhand der echten Antwort korrigieren.
2. Value Scanner: manuelle Quoteneingabe pro Spiel, EV mit `lib/engine/odds.ts`.
3. Supabase + serverseitiges Login (4 Nutzer, keine Registrierung), Migration der alten Wetten.
4. Wetttagebuch und Bankroll auf Basis `lib/engine/bankroll.ts`.
5. KI-Provider-Schicht (Gemini + optional OpenAI) mit Kostenlimit und Cache.
6. News (Code aus `api/news.js` übernehmen), PWA, Admin, Tests der Nutzerabläufe.
