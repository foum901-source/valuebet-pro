# ValueBet Pro v2 – Projektstatus (Stand 2026-12-18)
Zweig: `tipster-v2` (Produktion `main` bleibt unverändert). Ordner: `tipster/` (Next.js 15, TypeScript).

| Bereich | Status |
|---|---|
| Mathematische Engine (Quoten, Marge, EV, Kelly, Poisson/Dixon-Coles, Bankroll, Abrechnung) | FERTIG UND GETESTET (15 Tests, inkl. der 5 verbindlichen Testfälle) |
| ESPN-Provider (Spielplan, Live-Stand, Tabellen) | IMPLEMENTIERT, TEST AUSSTEHEND (Testumgebung hat ESPN gesperrt; Feldnamen der Tabelle sind Annahmen) |
| Neues Design, Home, Ligen, Spielseite, Quellen-Seite | TEILWEISE IMPLEMENTIERT (Build ok, visuell nicht geprüft) |
| Demo-Daten | ENTFERNT (nichts Erfundenes wird angezeigt) |
| Quoten / Value Scanner / manuelle Quoteneingabe | NOCH OFFEN (Engine vorhanden, UI fehlt) |
| Wetttagebuch, Bankroll-UI, Migration der alten localStorage-Daten (`vb_bets_v*`) | NOCH OFFEN |
| Login (serverseitig, 4 Nutzer), Datenbank (Supabase) | EXTERNER ZUGANG BENÖTIGT |
| KI (Gemini/OpenAI, Briefing, Chat) | EXTERNER ZUGANG BENÖTIGT |
| News, Benachrichtigungen, PWA, Admin, Team-Bereich | NOCH OFFEN |
Hinweis: Die alte App (`index.html`, `api/`) prüft die PIN nur im Browser und muss abgelöst werden.

## Stand 18.12.2026 (Abend)
- Stake-Quoten über OddsPapi live geprüft (132 Märkte pro Spiel). Zugeordnet: 1X2, Doppelte Chance, Beide treffen, Über/Unter 0,5-4,5.
- Value Scanner (/value) für Premier League gebaut; Quoten erst beim Öffnen eines Spiels (Kontingent 250/Monat).
- Offen: weitere Liga-IDs bei OddsPapi, Deployment der Next-App (eigenes Vercel-Projekt, Root `tipster`), Wettbuch, Login, ESPN-Feldnamen live prüfen.
