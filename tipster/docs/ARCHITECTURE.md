# Architektur (Stand Redesign-Branch)
- Next.js 15 App Router, TypeScript strict, Vitest. Hosting Vercel, Datenbank Supabase.
- Datenquellen: ESPN (Fußball, NBA, NHL), OpenLigaDB (3. Liga). `ESPN_BASE` überschreibt die ESPN-Adresse nur für lokale Tests (`tools/mock-espn.mjs`, erfundene Demo-Daten, nie produktiv).
- Modelle: `lib/engine/poisson.ts` (Fußball/Eishockey-Grundmodell), `lib/engine/basketball.ts` (NBA, nicht validiert). Pro Sportart eigenes Modul, keine Übertragung von Fußballrechnung.
- Zugang: Gerätefreigabe (Middleware). Öffentliche Vorschau: Schalter `PUBLIC_PREVIEW=1` (Standard aus), Allowlist in `lib/publicPreview.ts` (nur GET, nur lesende Seiten). Gast-Erkennung `lib/guest.ts`; Gäste sehen keine Bausteine mit gesperrten Schnittstellen (`GuestNote`).
- Alle Seiten sind dynamisch (Cookie-Lesen im Layout), ESPN-Abrufe bleiben per fetch-Revalidate zwischengespeichert.
- Geplantes Sportart-Modul-Interface: Datenanbieter-Adapter, Datenmodell, Regeln, Statistiken, Analyseverfahren, UI-Bausteine je Sportart; gemeinsame Basis für Zeit, Zugang, Benachrichtigung, Favoriten.

## Ergänzung V5 (Stand 2026-12-20)
- Gemeinsames Ereignismodell `Ev` für sieben Sportarten (`lib/sport.ts`). Echte Spiele werden über `toEv` (`lib/ev.ts`) angepasst, die Demo liefert `lib/demo.ts`. Sportartspezifische Ergebnisse liegen in `lib/result.ts`, Kampfabend in `lib/fight.ts`, Thesenprüfung in `lib/thesis.ts`.
- Heute, Live und Demo teilen sich `components/Today.tsx`. Filter und Sortierung laufen im Browser, die Adresse wird ohne Serverumweg mitgeführt. Das geöffnete Event rechts rendert der Server (`components/MatchPane.tsx`).
- Live-Stände: eine gemeinsame Abfrage `/api/live` alle 15 Sekunden je Seite (`components/LiveScore.tsx`), auf dem Server frisch gehalten durch `lib/fresh.ts`.
- Stern, Glocke und Tipp liegen als `tp_track` im Browser des Geräts (`lib/track.ts`). Tipps fürs Tippspiel gehen zusätzlich an `/api/tipp` und brauchen ein freigegebenes Gerät. Die Regel, wann ein Tipp möglich ist, steht einmal in `canTip` (`lib/ev.ts`) und gilt für Oberfläche und Schnittstelle.
- Gäste der öffentlichen Vorschau rufen keine gesperrten Schnittstellen auf (`components/Viewer.tsx`). Seiten mit Quoten stehen unter `/analysen/werkzeuge` und sind über `PRIVATE_UNDER` in `lib/publicPreview.ts` ausgenommen.
- Nur für lokale Tests: `ESPN_BASE` und `RSS_BASE` (nur `http://localhost:<Port>/...`) lenken die Abrufe auf `tools/mock-espn.mjs` um, `tools/mock-supabase.mjs` ersetzt die Datenbank. Testfeeds heißen sichtbar „Testquelle“, damit erfundene Überschriften nie unter dem Namen eines echten Mediums stehen.
