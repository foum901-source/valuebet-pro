# Sportdatenquellen (nur Verifiziertes, Rest offen)
| Sport | Quelle | Status |
|---|---|---|
| Fußball (Topligen, Pokale) | ESPN Site API (inoffiziell) | In Betrieb. Nutzungsbedingungen für kommerzielle Nutzung NICHT geprüft. |
| 3. Liga | OpenLigaDB (ODbL) | In Betrieb. Lizenz für kommerzielle Nutzung NICHT geprüft. Live-Stand grob. |
| NBA | ESPN | Spiele und Tabelle in Betrieb. Verletzungen/Ruhetage: keine Quelle. |
| NHL | ESPN | Spiele in Betrieb. DEL/DEL2: keine freie offizielle API gefunden. |
| WNBA, EuroLeague, BBL, MMA, Boxen, Tennis, E-Sport, Frauenfußball-Ligen | UNGEPRÜFT | Anbieter, Bedingungen, Abdeckung, Kosten je Sportart noch zu prüfen. Nichts davon ist angebunden. |
| Verletzungen, Aufstellungen (frühe), Wetter, Wettquoten-Beliebtheit | KEINE verifizierte Quelle | Nicht anzeigen, solange keine Quelle da ist. |

## Ergänzung V5 (Stand 2026-12-20)
- ESPN-Tagesübersicht: Am 19. und 20.12.2026 an echten Antworten abgelesen und in `tests/v5-daten.test.ts` nachgebaut: Status mit Abschnitt und Uhr, Abschnittsergebnisse, bei Fußball Tore und Karten, Mannschaftswerte (Fußball: Ballbesitz, Schüsse, Ecken, Fouls; NBA: Wurfquoten, Rebounds, Assists; NHL: Paraden), neutraler Spielort, Spielstätte. Nicht verwendet: die Formangabe der Quelle, weil ihre Reihenfolge unklar ist.
- Nachrichten: Sportschau (ARD) und kicker per RSS, nur Überschrift, Kurztext, Bild und Link. Nutzungsbedingungen nicht anwaltlich geprüft.
- MMA, Boxen, Tennis, E-Sport: weiterhin keine Datenquelle. Die App zeigt dafür ausschließlich die Demo mit erfundenen Paarungen und sagt das an jeder Stelle. OKTAGON MMA, GMC, UFC und PFL sind als Ziel genannt, nicht als Angebot.
- Vereinswappen: kommen von der ESPN-Bildadresse, nur für freigegebene Geräte. Bildrechte ungeklärt.
