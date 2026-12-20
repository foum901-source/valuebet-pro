# Tipster (ValueBet Pro) – Projektnotizen für Claude
Reine Analyse-/Info-App: keine Wetten, keine Buchmacher-Links, keine Einsatzempfehlungen. Quoten nur als "Marktquote". Keine Gewinn- oder "sicher"-Versprechen.

## Befehle (im Ordner tipster)
- `npm run typecheck` · `npm test` · `npm run build` – alle drei müssen grün sein, bevor gepusht wird.
- Push: `git push origin main-tipster:main` (Vercel-Projekt `valuebet-pro-u1wo`, Root `tipster`).

## Architektur in Kürze
Next.js 15 (App Router), Daten: ESPN (Spiele), OddsPapi (Quoten, nur Premier League verifiziert, 250 Req/Monat), Supabase (REST, RLS ohne Policies, nur Server-Key), OpenAI (Chat, optional Web-Suche), Telegram-Bot, Vercel-Crons. Modell: Poisson + Lernfaktor; Bilanz mit Brier/LogLoss/Wilson.

## Regeln
- Keine Schlüssel/Tokens im Code oder Chat. Der Owner trägt sie in Vercel ein.
- `.claude/` und `.uep2/` gehören nicht auf `main` (Branch `uep-pack`).
- Die Domain maisonsone.com (mit www) hängt seit 20.12.2026 am Projekt `valuebet-pro-u1wo`. Das alte Projekt `valuebet-pro` nicht anfassen (löschen nur mit ausdrücklichem Ja von Noah).
- Zahlen immer mit Quelle und Alter; fehlende Daten ehrlich anzeigen; nichts erfinden.
- Stand/Offenes: `PROJECT_STATUS.md`, `NEXT_STEPS.md`, `DECISIONS.md`, `IDEAS.md`.
