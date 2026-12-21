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

## Ergänzung V6.1 (Stand 2026-12-20)
- Persönliche Sportauswahl: reine Regeln in `lib/prefs.ts`, gelesen auf dem Server über `lib/mine.ts` (Cookie `tp_sports`), im Browser über `useViewer()` (`components/Viewer.tsx`). Der Schalter „Alle Sportarten“ steht als `alle=1` in der Adresse. Nichts davon liegt in der Datenbank.
- `POST /api/auswahl` setzt denselben Cookie vom Server (ein Jahr), nur für freigegebene Geräte und nur mit der Herkunft der eigenen Seite. Gäste der Vorschau rufen die Schnittstelle nicht auf.
- Dialoge teilen sich `components/useDialog.ts` (Fokus hinein, Tab bleibt im Dialog, Escape, Fokus zurück).
- Fremde Webseiten: `components/Ext.tsx` (Knopf und Bestätigungsdialog) und `lib/extern.ts` (Prüfung des Ziels). In den Seiten selbst steht kein Link mit fremder Adresse.
- Kein Ladezustand um die Seite: Es gibt keine `app/loading.tsx` und kein Suspense im Layout. Beim Wechsel bleibt die alte Ansicht stehen, bis die neue fertig ist. Grund und Messwerte: `docs/V6_STATUS.md`, Wächter: `tests/v6-navigation.test.ts`. Neue Seiten bitte ohne `loading.tsx` bauen.
- Links: Seiten und Bausteine importieren `Link` aus `@/components/Link`, nicht aus `next/link`. Die Hülle setzt `Pending` in jeden Link (`useLinkStatus`): Fortschritt nach dem Antippen und ein Anstoß, solange der Wechsel aussteht (`useNudge`). Bausteine mit eigenem Wechsel über den Router (`router.push` in einer Transition) setzen `<NudgeWhile on={pending} />` (Beispiel: `components/Today.tsx`). Im Layout läuft `Nudge` als allgemeines Netz (ein Anstoß pro Sekunde, nur bei sichtbarer Seite) und stellt die eine feste Region für Ansagen an Vorlesehilfen.
- Navigation, Schein-Leiste und Dialoge erscheinen nur, wo die Zugangsprüfung gelaufen ist: `gateRuns` in `lib/publicPreview.ts` spiegelt den matcher aus `middleware.ts` (ein Test hält beide gleich), `components/AppControls.tsx` wendet es an.
- Nachrichten: `lib/providers/rss.ts` (Feeds je Sportart), `lib/news.ts` (Schlüssel einer Meldung, Reiter je Sportart, Zuordnung zur Partie), `components/NewsReader.tsx` (Leseansicht). Die geöffnete Meldung steht als `m=<Schlüssel>` in der Adresse.

## Ergänzung V6.2 (Stand 2026-12-21)
- Heute und Live (`components/Today.tsx`): keine rechte Detailansicht mehr. Breit stehen die Blöcke in einem Raster (`.v-rows`, Spalten ab 360 px). Ein Tipp folgt dem Link ins Match Center. „Parallel verfolgen“ (`mv=` in der Adresse) öffnet rechts die Felder nur auf ausdrücklichen Wunsch. `?e=` leitet serverseitig ins Match Center.
- Navigation: `AREAS` (neun Bereiche) und `SUB` (Unterpunkte, zurzeit Analysen) in `lib/navtree.ts`; `activeSub` ordnet Pfade zu. Leiste und Menü in `components/Shell.tsx`, Reiter auf den Seiten in `components/AnalyseNav.tsx`.
- Aktualisieren: `components/Refresh.tsx` (Knopf und Anzeige) mit den Regeln aus `lib/refresh.ts`. `Top` nimmt `refresh="off"` für Seiten mit knappen Kontingenten.
- Eigene Redaktion: `lib/redaktion.ts` (reine Funktionen, jede Zeile mit Belegen), `components/Redaktion.tsx` (lädt heute und gestern, filtert nach Sportart und Reiter).
- Modellgüte: `lib/guete.ts` (Trefferquote pro Spiel, Flaggen, ausgeschriebene Wettbewerbe), Seite `app/bilanz/page.tsx`.
- Schnelltipp: `components/QuickTip.tsx` (Dialog, speichert beim Wählen), genutzt in Heute, Live und Meine Tipps.
- Kommentare: `app/api/kommentar/route.ts` kann Antworten (`parent`) und Reaktionen (`a: "react"`), sobald `docs/V62_DATENBANK.sql` eingespielt ist; vorher Rückfall ohne Fehler.
- Fehler an Aufrufer nur als feste Texte, Einzelheiten über `logError` (`lib/errors.ts`) ins Server-Log.
- Seitensperre: Der matcher in `middleware.ts` nimmt nur noch die Zugangsseite, ihre Schnittstelle, die Zeitgeber und echte Dateien aus (`favicon.ico`, `icon-192.png`, `icon-512.png`, `apple-icon.png`, `manifest.webmanifest`). Neue öffentliche Dateien müssen dort und in `GATE_MATCHER` eingetragen werden.
