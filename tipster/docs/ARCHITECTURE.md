# Architektur (Stand Redesign-Branch)
- Next.js 15 App Router, TypeScript strict, Vitest. Hosting Vercel, Datenbank Supabase.
- Datenquellen: ESPN (Fußball, NBA, NHL), OpenLigaDB (3. Liga). `ESPN_BASE` überschreibt die ESPN-Adresse nur für lokale Tests (`tools/mock-espn.mjs`, erfundene Demo-Daten, nie produktiv).
- Modelle: `lib/engine/poisson.ts` (Fußball/Eishockey-Grundmodell), `lib/engine/basketball.ts` (NBA, nicht validiert). Pro Sportart eigenes Modul, keine Übertragung von Fußballrechnung.
- Zugang: Gerätefreigabe (Middleware). Öffentliche Vorschau: Schalter `PUBLIC_PREVIEW=1` (Standard aus), Allowlist in `lib/publicPreview.ts` (nur GET, nur lesende Seiten). Gast-Erkennung `lib/guest.ts`; Gäste sehen keine Bausteine mit gesperrten Schnittstellen (`GuestNote`).
- Alle Seiten sind dynamisch (Cookie-Lesen im Layout), ESPN-Abrufe bleiben per fetch-Revalidate zwischengespeichert.
- Geplantes Sportart-Modul-Interface: Datenanbieter-Adapter, Datenmodell, Regeln, Statistiken, Analyseverfahren, UI-Bausteine je Sportart; gemeinsame Basis für Zeit, Zugang, Benachrichtigung, Favoriten.
